import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Survey, LogicRule } from '../../types';
import { useToast } from '../../components/ui/useToast';
import { Spinner } from '../../components/ui/Spinner';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { nanoid } from 'nanoid';
import api from '../../lib/api';
import {
  ReactFlow,
  Background,
  Controls,
  Connection,
  Edge,
  Node,
  MarkerType,
  Handle,
  Position,
  useNodesState,
  useEdgesState,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Save, Trash2, Plus, GitMerge, AlertTriangle } from 'lucide-react';

const QuestionNode = ({ data }: { data: { title: string; isEnd: boolean; order: number; selected?: boolean } }) => {
  return (
    <div className={`logic-question-node ${data.selected ? 'is-selected' : ''} ${data.isEnd ? 'is-end' : ''}`}>
      <Handle type="target" position={Position.Top} className="h-2.5 w-2.5" />
      <div className="flex flex-col">
        <span className="text-xs font-semibold text-[#66718a]">
          {data.isEnd ? 'END' : `Q${data.order + 1}`}
        </span>
        <span className="max-w-37.5 truncate text-sm font-bold text-[#172342]">
          {data.title || 'Untitled Question'}
        </span>
      </div>
      {!data.isEnd && <Handle type="source" position={Position.Bottom} className="h-2.5 w-2.5" />}
    </div>
  );
};

const nodeTypes = { question: QuestionNode };

const FitViewOnResize: React.FC<{ containerRef: React.RefObject<HTMLDivElement | null> }> = ({ containerRef }) => {
  const { fitView } = useReactFlow();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let frame = 0;

    const observer = new ResizeObserver(() => {
      const nextWidth = container.clientWidth;
      const nextHeight = container.clientHeight;
      if (!nextWidth || !nextHeight || (nextWidth === width && nextHeight === height)) return;

      width = nextWidth;
      height = nextHeight;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        void fitView({ padding: 0.1 });
      });
    });

    observer.observe(container);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [containerRef, fitView]);

  return null;
};

export const LogicFlowPage: React.FC = () => {
  const { surveyId } = useParams<{ surveyId: string }>();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const logicFlowCanvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchSurvey = async () => {
      try {
        const res = await api.get(`/surveys/${surveyId}`);
        setSurvey(res.data.survey);
      } catch {
        addToast('Failed to load survey', 'error');
        navigate('/dashboard');
      } finally {
        setIsLoading(false);
      }
    };
    fetchSurvey();
  }, [surveyId, navigate, addToast]);

  useEffect(() => {
    if (!survey) return;

    const generatedNodes: Node[] = survey.questions.map((q, i) => ({
      id: q.id,
      type: 'question',
      position: { x: 250, y: i * 150 + 50 },
      data: { title: q.title, isEnd: false, order: i, selected: false },
    }));

    generatedNodes.push({
      id: 'end',
      type: 'question',
      position: { x: 250, y: survey.questions.length * 150 + 50 },
      data: { title: 'Submit survey', isEnd: true, order: -1, selected: false },
    });

    const generatedEdges: Edge[] = [];

    for (let i = 0; i < survey.questions.length; i++) {
      const q = survey.questions[i];
      const hasRule = survey.logic?.find((r) => r.sourceQuestionId === q.id);
      const targetId = i < survey.questions.length - 1 ? survey.questions[i + 1].id : 'end';

      generatedEdges.push({
        id: `default-${q.id}-${targetId}`,
        source: q.id,
        target: targetId,
        type: 'smoothstep',
        animated: !hasRule,
        style: { stroke: hasRule ? '#b9c3d8' : '#fdb92b', strokeWidth: hasRule ? 1 : 2, strokeDasharray: hasRule ? '5 5' : 'none' },
        markerEnd: { type: MarkerType.ArrowClosed, color: hasRule ? '#b9c3d8' : '#fdb92b' },
      });
    }

    survey.logic?.forEach((rule) => {
      generatedEdges.push({
        id: rule.id,
        source: rule.sourceQuestionId,
        target: rule.targetQuestionId,
        type: 'smoothstep',
        label: `${rule.condition.replace('_', ' ')} ${rule.value || '…'}`,
        labelStyle: { fill: '#8a5a00', fontWeight: 700, fontSize: 11 },
        labelBgStyle: { fill: '#fff3d1', fillOpacity: 0.96 },
        animated: true,
        style: { stroke: selectedRuleId === rule.id ? '#3b62c4' : '#fdb92b', strokeWidth: selectedRuleId === rule.id ? 3 : 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: selectedRuleId === rule.id ? '#3b62c4' : '#fdb92b' },
      });
    });

    setNodes(generatedNodes);
    setEdges(generatedEdges);
  }, [survey, selectedRuleId, setNodes, setEdges]);

  useEffect(() => {
    setNodes((currentNodes) =>
      currentNodes.map((node) => ({
        ...node,
        data: {
          ...node.data,
          selected: Boolean(
            selectedRuleId &&
              survey?.logic?.some(
                (rule) =>
                  rule.id === selectedRuleId &&
                  (rule.sourceQuestionId === node.id || rule.targetQuestionId === node.id)
              )
          ),
        },
      }))
    );
  }, [selectedRuleId, survey?.logic, setNodes]);

  const handleSave = async () => {
    if (!survey) return;
    setIsSaving(true);
    try {
      await api.put(`/surveys/${survey._id}`, { logic: survey.logic });
      addToast('Logic rules saved', 'success');
    } catch {
      addToast('Failed to save logic rules', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const addRule = () => {
    if (!survey) return;
    const newRule: LogicRule = {
      id: nanoid(8),
      sourceQuestionId: survey.questions[0]?.id || '',
      condition: 'equals',
      value: '',
      targetQuestionId: 'end',
    };
    setSurvey({ ...survey, logic: [...(survey.logic || []), newRule] });
    setSelectedRuleId(newRule.id);
  };

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!survey || !connection.source || !connection.target) return;
      if (connection.source === 'end' || connection.source === connection.target) return;

      const newRule: LogicRule = {
        id: nanoid(8),
        sourceQuestionId: connection.source,
        condition: 'equals',
        value: '',
        targetQuestionId: connection.target,
      };
      setSurvey((prev) => (prev ? { ...prev, logic: [...(prev.logic || []), newRule] } : prev));
      setSelectedRuleId(newRule.id);
      addToast('Branching rule created from canvas connection', 'success');
    },
    [survey, addToast]
  );

  const updateRule = (id: string, updates: Partial<LogicRule>) => {
    if (!survey) return;
    setSurvey({
      ...survey,
      logic: survey.logic.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    });
  };

  const removeRule = (id: string) => {
    if (!survey) return;
    setSurvey({
      ...survey,
      logic: survey.logic.filter((r) => r.id !== id),
    });
    if (selectedRuleId === id) setSelectedRuleId(null);
  };

  const questionOptions = useMemo(() => {
    if (!survey) return [];
    return survey.questions.map((q) => ({ label: `Q${q.order + 1}: ${q.title}`, value: q.id }));
  }, [survey]);

  const targetOptions = useMemo(() => {
    if (!survey) return [];
    return [
      ...survey.questions.map((q) => ({ label: `Q${q.order + 1}: ${q.title}`, value: q.id })),
      { label: 'End of Survey (Submit)', value: 'end' },
    ];
  }, [survey]);

  if (isLoading || !survey) {
    return (
      <AppShell>
        <div className="flex h-full items-center justify-center">
          <Spinner size="lg" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell survey={survey}>
      <div className="flex min-h-full flex-col gap-5">
        <div className="logic-page-heading">
          <div>
            <p className="mb-1 text-xs font-semibold text-[#66718a]">Logic flow</p>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#172342]">Guide every response</h2>
            <p className="mt-1 text-sm text-[#66718a]">
              Create rules in the sidebar or drag between node handles on the canvas to branch questions.
            </p>
          </div>
          <span className="hidden rounded-full bg-[#eaf0ff] px-3 py-1.5 text-xs font-bold text-[#4169b2] sm:inline-flex">
            {survey.logic?.length || 0} {(survey.logic?.length || 0) === 1 ? 'rule' : 'rules'}
          </span>
        </div>
        <div className="logic-flow-height flex min-h-0 gap-6">
          {/* Logic Rules Sidebar */}
          <div className="logic-rule-sidebar flex h-full shrink-0 flex-col overflow-hidden rounded-2xl border border-[#e4e9f3] bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-[#e4e9f3] bg-[#f8faff] p-4">
              <h3 className="flex items-center font-extrabold text-[#172342]">
                <GitMerge className="mr-2 h-4 w-4 text-[#4169b2]" />
                Branching rules
              </h3>
              <Button size="sm" onClick={handleSave} isLoading={isSaving}>
                <Save className="mr-2 h-4 w-4" /> Save
              </Button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {!survey.logic || survey.logic.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#dce3f2] bg-[#f8faff] px-4 py-8 text-center text-sm text-[#66718a]">
                  Add a rule or connect two question handles on the canvas to branch your survey.
                </div>
              ) : (
                survey.logic.map((rule) => (
                  <Card
                    key={rule.id}
                    onMouseEnter={() => setSelectedRuleId(rule.id)}
                    onClick={() => setSelectedRuleId(rule.id)}
                    className={`logic-rule-card border-[#e4e9f3] bg-[#f8faff] p-4 shadow-none transition-all ${
                      selectedRuleId === rule.id ? 'is-selected border-[#3b62c4] ring-2 ring-[#3b62c4]/20' : ''
                    }`}
                  >
                    <div className="space-y-3">
                      {(() => {
                        const sourceIndex = survey.questions.findIndex((question) => question.id === rule.sourceQuestionId);
                        const targetIndex = survey.questions.findIndex((question) => question.id === rule.targetQuestionId);
                        return targetIndex >= 0 && targetIndex <= sourceIndex ? (
                          <div className="logic-loop-warning">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            This rule points to an earlier question.
                          </div>
                        ) : null;
                      })()}
                      <div>
                        <label className="text-xs font-semibold text-[#66718a]">If</label>
                        <Select
                          value={rule.sourceQuestionId}
                          onValueChange={(sourceQuestionId) => updateRule(rule.id, { sourceQuestionId })}
                          options={questionOptions}
                          className="mt-1 h-8 text-sm"
                        />
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <Select
                            value={rule.condition}
                            onValueChange={(condition) => updateRule(rule.id, { condition: condition as any })}
                            options={[
                              { label: 'is', value: 'equals' },
                              { label: 'is not', value: 'not_equals' },
                              { label: 'contains', value: 'contains' },
                              { label: 'greater than', value: 'greater_than' },
                              { label: 'less than', value: 'less_than' },
                            ]}
                            className="h-8 text-sm"
                          />
                        </div>
                        <div className="flex-1">
                          <Input
                            value={rule.value}
                            onChange={(e) => updateRule(rule.id, { value: e.target.value })}
                            placeholder="Enter a value"
                            className="h-8 text-sm"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-[#66718a]">Then go to</label>
                        <Select
                          value={rule.targetQuestionId}
                          onValueChange={(targetQuestionId) => updateRule(rule.id, { targetQuestionId })}
                          options={targetOptions}
                          className="mt-1 h-8 border-primary/50 text-sm focus:border-primary"
                        />
                      </div>
                      <div className="flex justify-end pt-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeRule(rule.id);
                          }}
                          className="h-7 text-[#b42318] hover:bg-[#fff0ef] hover:text-[#8f1d14]"
                        >
                          <Trash2 className="mr-1 h-3 w-3" /> Remove
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}

              <Button variant="outline" className="w-full border-dashed" onClick={addRule}>
                <Plus className="mr-2 h-4 w-4" /> Add rule
              </Button>
            </div>
          </div>

          {/* React Flow Canvas */}
          <div ref={logicFlowCanvasRef} className="logic-flow-canvas relative flex-none overflow-hidden rounded-2xl border border-[#dce3f2] shadow-inner lg:flex-1">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={handleConnect}
              onEdgeClick={(_, edge) => {
                if (!edge.id.startsWith('default-')) setSelectedRuleId(edge.id);
              }}
              onNodeClick={(_, node) => {
                const matchingRule = survey.logic?.find((r) => r.sourceQuestionId === node.id);
                setSelectedRuleId(matchingRule ? matchingRule.id : null);
              }}
              nodeTypes={nodeTypes}
              fitView
              attributionPosition="bottom-right"
            >
              <Background color="#dfe6f5" gap={18} />
              <Controls position="bottom-left" showInteractive={false} />
              <FitViewOnResize containerRef={logicFlowCanvasRef} />
            </ReactFlow>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
