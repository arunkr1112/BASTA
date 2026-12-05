For the current development phase, we are building a production-quality frontend prototype. The UI, UX, features and workflows are still evolving, so comprehensive automated testing is premature.

Change the development approach as follows:

1. Stop creating new unit tests, component tests and comprehensive Playwright test cases for every feature.
2. Do not spend tokens maintaining or updating large test suites while UI and functionality are frequently changing.
3. Do not delete existing source code or tests unnecessarily. Keep the testing infrastructure available for the future.
4. Continue running:
   - TypeScript type checks
   - ESLint
   - Vite production build
5. Perform basic manual smoke testing of the affected screens and critical interactions.
6. Fix compilation errors, broken imports, runtime errors and obvious functional regressions.
7. Do not introduce new testing dependencies unless explicitly requested.

Our current priority is:
- UI/UX refinement
- Consistent design system
- Functional workflows
- Reusable components
- Maintainable feature architecture
- Responsive behaviour

Once the UI and features are approved and the design is frozen, we will introduce a comprehensive testing strategy before starting the actual Spring Boot backend integration.

Treat this as a deliberate development-stage decision, not as a permanent decision to avoid testing.
