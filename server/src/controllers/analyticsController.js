const mongoose = require('mongoose');
const Survey = require('../models/Survey');
const Response = require('../models/Response');
const { collectQuestionAnalytics } = require('../services/questionAnalytics');

exports.getAnalytics = async (req, res, next) => {
  try {
    const survey = await Survey.findOne({ _id: req.params.id, userId: req.user.id });
    if (!survey) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const responseCount = await Response.countDocuments({ surveyId: req.params.id });

    if (responseCount === 0) {
      return res.json({
        surveyId: survey._id,
        title: survey.title,
        totalResponses: 0,
        lastResponseAt: null,
        responseOverTime: [],
        questions: survey.questions.map((q) => ({
          id: q.id,
          title: q.title,
          type: q.type,
          data: [],
        })),
      });
    }

    const [responseOverTime, latestResponse, timeAgg, questionAnalytics] = await Promise.all([
      Response.aggregate([
        { $match: {
          surveyId: new mongoose.Types.ObjectId(req.params.id),
          'metadata.submittedAt': { $type: 'date' },
        } },
        { $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$metadata.submittedAt',
              timezone: 'UTC',
            },
          },
          count: { $sum: 1 },
        }},
        { $sort: { _id: 1 } },
        { $project: { _id: 0, date: '$_id', count: 1 } },
      ]),
      Response.findOne({ surveyId: req.params.id })
        .sort({ 'metadata.submittedAt': -1 })
        .select('metadata.submittedAt')
        .lean(),
      Response.aggregate([
        { $match: { surveyId: new mongoose.Types.ObjectId(req.params.id) } },
        { $group: {
          _id: null,
          avgTime: { $avg: '$metadata.completionTime' },
          minTime: { $min: '$metadata.completionTime' },
          maxTime: { $max: '$metadata.completionTime' },
        }},
      ]),
      collectQuestionAnalytics(
        survey.questions,
        Response.find({ surveyId: req.params.id }).select('answers').lean().cursor()
      ),
    ]);

    const completionStats = timeAgg[0] || { avgTime: 0, minTime: 0, maxTime: 0 };

    res.json({
      surveyId: survey._id,
      title: survey.title,
      totalResponses: responseCount,
      completionStats,
      lastResponseAt: latestResponse?.metadata?.submittedAt || null,
      responseOverTime,
      questions: questionAnalytics,
    });
  } catch (err) {
    next(err);
  }
};
