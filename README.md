<p align="center">
  <img src="client/public/Lunar.png" alt="Lunar Platform logo" width="160" />
</p>

<h1 align="center">Lunar Platform</h1>

<p align="center">Create better surveys, make responding feel natural, and turn feedback into insight.</p>

## What is Lunar?

Lunar is a web-based survey platform that brings survey creation, response collection, and results analysis together in one workspace. It helps teams and individuals move from a question they want answered to a shareable survey and an organized view of the feedback they receive.

## Why Lunar?

Collecting useful feedback should not require stitching together separate tools for building forms, sharing them, and making sense of the results. Lunar is designed to make that process more connected: creators can shape the survey and respondent experience, while responses and analytics remain close at hand.

The platform also gives survey creators control over how a survey looks and how respondents move through it. Branching logic can keep question paths relevant, and previewing helps creators review the experience before sharing it.

## Highlights

- **Flexible survey building:** Create surveys with multiple question types and configure question options.
- **Relevant question paths:** Use branching rules to direct respondents based on their answers.
- **Customizable presentation:** Adjust colors, fonts, corner roundness, and page layout.
- **Public respondent pages:** Share surveys through public links and support draft recovery for returning respondents.
- **Survey management:** Create, publish, close, reopen, and organize surveys from a dashboard.
- **Results and analytics:** Review submissions and summarized survey results.
- **Portable data:** Export responses as CSV or JSON.
- **Responsive experience:** Use the dashboard and respondent pages across phone, tablet, and desktop sizes.

## How it fits together

1. **Create** a survey and add the questions you need.
2. **Personalize** its appearance and configure question flow.
3. **Preview and share** the respondent experience using a public link.
4. **Review and export** submissions and analytics from the workspace.

## Project structure

| Path | Role |
| --- | --- |
| `client/` | React and TypeScript web application, including the dashboard and public survey experience |
| `server/` | Express API, authentication, survey and response endpoints, and MongoDB models |
| `shared/` | Reusable branching-logic and CSV-safety helpers |

### Technology

Lunar is built with React, TypeScript, and Vite on the frontend, and Node.js, Express, and MongoDB on the backend. Shared JavaScript modules keep selected survey and data-handling behavior consistent across the app.

## Project background

Lunar was vibe-coded as part of the Google AI Professional Certificate learning journey. The project explores how AI-assisted development can help turn a product idea into a working application, while bringing together survey design, respondent experience, and feedback analysis.

## License

This project is available under the MIT License. See [LICENSE](LICENSE).
