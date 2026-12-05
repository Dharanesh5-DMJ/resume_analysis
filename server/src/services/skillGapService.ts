import type {
  ISkillGap,
  IWeeklyMilestone,
  ILearningResource,
  IAssessmentItem,
  IPracticalProject,
  ISuggestedBullet,
  SkillCategory
} from '../models/LearningRoadmap.js';
import { callAiApi } from './ai.js';
import { z } from 'zod';

export interface VerifiedSkillMetadata {
  skill: string;
  name: string;
  aliases: string[];
  category: 'frontend' | 'backend' | 'devops' | 'database' | 'fundamentals' | 'architecture';
  whyItMatters: string;
  essentialForRoles: string[];
  beneficialForRoles: string[];
  recommendedProficiency: 'beginner' | 'intermediate' | 'advanced';
  resources: ILearningResource[];
  objectives: string[];
  handsOnTasks: string[];
  estimatedHours: number;
  assessment: IAssessmentItem[];
  practicalProject: Omit<IPracticalProject, 'status' | 'projectUrl'>;
  suggestedBulletTemplate: {
    bullet: string;
    explanation: string;
  };
}

export const VERIFIED_SKILLS_CATALOG: Record<string, VerifiedSkillMetadata> = {
  react: {
    skill: 'react',
    name: 'React.js',
    aliases: ['react', 'reactjs', 'react.js'],
    category: 'frontend',
    whyItMatters: 'Industry-standard declarative UI library for building dynamic single-page web applications with composable component architecture.',
    essentialForRoles: ['frontend developer', 'react developer', 'full stack developer', 'web developer'],
    beneficialForRoles: ['ui engineer', 'software engineer', 'javascript developer'],
    recommendedProficiency: 'intermediate',
    resources: [
      {
        title: 'React Official Documentation & Interactive Quickstart',
        url: 'https://react.dev/learn',
        platform: 'React Official Docs',
        isFree: true,
        type: 'documentation'
      },
      {
        title: 'freeCodeCamp: Full Modern React 19 Course',
        url: 'https://www.freecodecamp.org/news/learn-react-full-course/',
        platform: 'freeCodeCamp',
        isFree: true,
        type: 'course'
      },
      {
        title: 'Thinking in React: Component Hierarchy & State',
        url: 'https://react.dev/learn/thinking-in-react',
        platform: 'React Official Docs',
        isFree: true,
        type: 'interactive'
      }
    ],
    objectives: [
      'Master JSX, props vs state, and unidirectional data flow.',
      'Proficiently use core hooks: useState, useEffect, useMemo, useCallback, and useRef.',
      'Implement scalable custom hooks for reusable business and data-fetching logic.',
      'Manage complex shared state using React Context or modern lightweight stores.'
    ],
    handsOnTasks: [
      'Refactor an imperative DOM script into declarative React functional components.',
      'Build a custom `useDebounce` hook to optimize live search filter performance.',
      'Create an accessible modal system with focus traps and keyboard navigation.'
    ],
    estimatedHours: 12,
    assessment: [
      {
        question: 'When should you use the `useEffect` hook in a functional component?',
        options: [
          'To calculate derived state that can be computed during render.',
          'To synchronize with external systems like network APIs, timers, or DOM subscriptions.',
          'To store persistent mutable variables without causing re-renders.',
          'To define callback functions passed to child components.'
        ],
        answerIndex: 1,
        explanation: '`useEffect` is specifically designed for side effects that synchronize component state with external systems like APIs or event listeners.'
      },
      {
        question: 'What is the primary benefit of passing a function to `useState` (lazy initialization)?',
        options: [
          'It makes the state read-only.',
          'It avoids running expensive initial computations on every subsequent re-render.',
          'It enables asynchronous state updates.',
          'It prevents child components from rendering.'
        ],
        answerIndex: 1,
        explanation: 'Passing a function initializer `useState(() => computeExpensiveValue())` ensures the function only executes during the initial mount, not on subsequent renders.'
      }
    ],
    practicalProject: {
      title: 'Interactive SaaS Workflow Dashboard',
      objective: 'Build a production-grade analytics dashboard with stateful filters, responsive chart widgets, and real-time data updates.',
      acceptanceCriteria: [
        'Componentized layout with sidebar navigation, header metrics, and data tables.',
        'Filtering and sorting without page reloads using clean URL search params.',
        'Optimistic UI updates with loading skeletons and robust error boundaries.',
        'Responsive layout across mobile, tablet, and desktop viewports.'
      ],
      suggestedTechnologies: ['React', 'TypeScript', 'Vite', 'Lucide Icons', 'CSS Modules'],
      steps: [
        'Scaffold project using Vite and configure TypeScript strictly.',
        'Design modular component hierarchy: Layout, StatCards, FilterBar, DataTable.',
        'Implement custom data fetcher hook with caching and error retry states.',
        'Add keyboard navigation and dark/light theme persistence.'
      ],
      testingDeploymentTips: [
        'Write unit tests for custom hooks using Vitest and React Testing Library.',
        'Deploy free to Vercel, Netlify, or GitHub Pages with CI build validation.'
      ],
      githubGuidance: 'Include a clean README with a demo GIF, architecture diagram, live link, and setup commands.'
    },
    suggestedBulletTemplate: {
      bullet: 'Architected responsive React single-page dashboard featuring custom hooks and stateful filters, decreasing page re-render latency by [X%] across [N] active views.',
      explanation: 'Highlights component architecture, custom hook implementation, and measurable performance enhancement.'
    }
  },

  typescript: {
    skill: 'typescript',
    name: 'TypeScript',
    aliases: ['typescript', 'ts'],
    category: 'fundamentals',
    whyItMatters: 'Provides compile-time type safety, self-documenting APIs, and refactoring confidence for medium-to-large engineering teams.',
    essentialForRoles: ['frontend developer', 'backend developer', 'full stack developer', 'software engineer'],
    beneficialForRoles: ['react developer', 'node.js developer', 'devops engineer'],
    recommendedProficiency: 'intermediate',
    resources: [
      {
        title: 'TypeScript for JavaScript Programmers: Official Handbook',
        url: 'https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html',
        platform: 'TypeScript Official Docs',
        isFree: true,
        type: 'documentation'
      },
      {
        title: 'freeCodeCamp: TypeScript Full Course for Beginners',
        url: 'https://www.freecodecamp.org/news/learn-typescript-beginners-guide/',
        platform: 'freeCodeCamp',
        isFree: true,
        type: 'tutorial'
      },
      {
        title: 'Execute TypeScript in the Interactive Browser Playground',
        url: 'https://www.typescriptlang.org/play',
        platform: 'TypeScript Official',
        isFree: true,
        type: 'interactive'
      }
    ],
    objectives: [
      'Master interfaces, type aliases, union & intersection types, and literal types.',
      'Utilize generics effectively for reusable type-safe functions, classes, and components.',
      'Understand type narrowing with type guards (`typeof`, `instanceof`, discrimination unions).',
      'Leverage utility types like `Partial`, `Pick`, `Omit`, `Record`, and `ReturnType`.'
    ],
    handsOnTasks: [
      'Convert an untyped JavaScript utility library into strict TypeScript (`strict: true`).',
      'Create a type-safe API client wrapper with generic response mapping.',
      'Implement a discriminated union pattern for state machines with exhaustiveness checks.'
    ],
    estimatedHours: 10,
    assessment: [
      {
        question: 'Which TypeScript utility type constructs a type with all properties of Type set to optional?',
        options: ['Required<T>', 'Partial<T>', 'Readonly<T>', 'Omit<T, K>'],
        answerIndex: 1,
        explanation: '`Partial<T>` returns a type where every field in `T` is marked as optional (`?:`).'
      },
      {
        question: 'What is the purpose of the `unknown` type compared to `any`?',
        options: [
          'It allows invoking any method without compiler checks.',
          'It is identical to `any` but has higher runtime performance.',
          'It represents any value but forces explicit type checking/narrowing before operations can be performed.',
          'It can only hold `null` or `undefined`.'
        ],
        answerIndex: 2,
        explanation: '`unknown` is the type-safe counterpart of `any`. You cannot perform arbitrary operations on an `unknown` variable without narrowing it first.'
      }
    ],
    practicalProject: {
      title: 'Type-Safe Schema Validation and API SDK',
      objective: 'Create a published or reusable TypeScript SDK with strict type definitions, runtime input validation, and zero `any` declarations.',
      acceptanceCriteria: [
        'Strict mode enabled (`noImplicitAny: true`, `strictNullChecks: true`).',
        'Generic HTTP response parser that validates payload shape at runtime.',
        'Exported `.d.ts` declaration maps and full TSDoc documentation comments.'
      ],
      suggestedTechnologies: ['TypeScript', 'Zod', 'Vitest', 'tsup / npm'],
      steps: [
        'Initialize repository with `tsconfig.json` tuned for modern ES modules.',
        'Define core domain models and validation schemas using Zod.',
        'Write generic request builder and error boundary handlers.',
        'Build and package definitions into clean dist output.'
      ],
      testingDeploymentTips: [
        'Test type assertions using `expectTypeOf` in Vitest.',
        'Configure automated type-checking via GitHub Actions on PRs.'
      ],
      githubGuidance: 'Document type safety features, code examples, and instructions for importing types into consumer applications.'
    },
    suggestedBulletTemplate: {
      bullet: 'Migrated [X] core microservices/modules to strict TypeScript with comprehensive generic interfaces, eliminating runtime type errors and enhancing dev velocity.',
      explanation: 'Demonstrates strict typing standards, elimination of defects, and measurable developer productivity improvement.'
    }
  },

  'node.js': {
    skill: 'node.js',
    name: 'Node.js & Express',
    aliases: ['node', 'node.js', 'nodejs', 'express', 'express.js'],
    category: 'backend',
    whyItMatters: 'Enables high-concurrency non-blocking backend server development, RESTful APIs, and microservices using JavaScript/TypeScript.',
    essentialForRoles: ['backend developer', 'full stack developer', 'node.js developer', 'api engineer'],
    beneficialForRoles: ['frontend developer', 'software engineer', 'devops engineer'],
    recommendedProficiency: 'intermediate',
    resources: [
      {
        title: 'Node.js Official Documentation & Guides',
        url: 'https://nodejs.org/en/learn',
        platform: 'Node.js Official',
        isFree: true,
        type: 'documentation'
      },
      {
        title: 'Express.js Routing, Middleware & Security Guide',
        url: 'https://expressjs.com/en/starter/installing.html',
        platform: 'Express.js Official',
        isFree: true,
        type: 'documentation'
      },
      {
        title: 'freeCodeCamp: Backend Development with Node.js and Express',
        url: 'https://www.freecodecamp.org/learn/back-end-development-and-apis/',
        platform: 'freeCodeCamp',
        isFree: true,
        type: 'course'
      }
    ],
    objectives: [
      'Master the Node.js event loop, non-blocking I/O, streams, and buffer operations.',
      'Design RESTful APIs following standard HTTP status codes, verbs, and JSON contracts.',
      'Implement robust middleware pipelines for authentication, logging, CORS, and rate limiting.',
      'Handle production errors gracefully with centralized error handlers and uncaught exception catching.'
    ],
    handsOnTasks: [
      'Create an Express middleware that validates JWT tokens and enforces role-based permissions.',
      'Build a streaming file upload endpoint that parses documents in memory without disk writes.',
      'Implement rate limiting and double-submit CSRF cookie protection for mutating routes.'
    ],
    estimatedHours: 14,
    assessment: [
      {
        question: 'Why should CPU-intensive tasks (e.g. heavy crypto or image processing) be avoided on the main Node.js thread?',
        options: [
          'Node.js automatically terminates threads that exceed 100ms.',
          'They block the event loop, preventing all concurrent incoming network requests from being processed.',
          'Node.js will crash with an Out of Memory error.',
          'Express routers do not support asynchronous functions.'
        ],
        answerIndex: 1,
        explanation: 'Because Node.js executes JavaScript on a single-threaded event loop, long synchronous CPU operations block the loop from handling other pending I/O events.'
      },
      {
        question: 'What is the correct Express middleware signature for handling errors?',
        options: [
          '(req, res, next) => {}',
          '(err, req, res, next) => {}',
          '(err, req, res) => {}',
          '(req, res, err) => {}'
        ],
        answerIndex: 1,
        explanation: 'Express identifies error-handling middleware specifically by checking for an arity of 4 arguments: `(err, req, res, next)`.'
      }
    ],
    practicalProject: {
      title: 'Secure Multi-Tenant REST API & Authentication Service',
      objective: 'Build a production-ready REST API featuring JWT cookies, CSRF protection, input sanitization, and structured logging.',
      acceptanceCriteria: [
        'Secure token issuance with HttpOnly/SameSite cookies.',
        'Data validation middleware using Zod or Joi schemas.',
        'Comprehensive unit & integration test coverage (>80%).',
        'Standardized error responses with appropriate HTTP 4xx/5xx status codes.'
      ],
      suggestedTechnologies: ['Node.js', 'Express', 'TypeScript', 'Supertest', 'Vitest'],
      steps: [
        'Set up Express server with Helmet security headers and CORS configurations.',
        'Build authentication routes: register, login, refresh, and logout.',
        'Implement rate limiting and input validation middlewares.',
        'Write integration tests verifying status codes, cookies, and unauthorized access rejection.'
      ],
      testingDeploymentTips: [
        'Use Supertest with Vitest for fast, in-memory integration testing.',
        'Deploy with PM2 or Docker on Render, Fly.io, or AWS.'
      ],
      githubGuidance: 'Provide comprehensive OpenAPI/Swagger documentation or a Postman collection in the repository.'
    },
    suggestedBulletTemplate: {
      bullet: 'Engineered secure Node.js/Express REST APIs with JWT cookies and double-submit CSRF tokens, serving [N] requests/sec with average response latency under [Xms].',
      explanation: 'Highlights security standards, throughput capability, and low latency.'
    }
  },

  mongodb: {
    skill: 'mongodb',
    name: 'MongoDB & Mongoose',
    aliases: ['mongodb', 'mongo', 'mongoose', 'nosql'],
    category: 'database',
    whyItMatters: 'Leading document database offering flexible JSON-like schemas, powerful aggregation pipelines, and high horizontal scalability.',
    essentialForRoles: ['full stack developer', 'backend developer', 'mern developer'],
    beneficialForRoles: ['software engineer', 'database developer'],
    recommendedProficiency: 'intermediate',
    resources: [
      {
        title: 'MongoDB University: Official Free Certification Learning Paths',
        url: 'https://learn.mongodb.com/',
        platform: 'MongoDB University',
        isFree: true,
        type: 'course'
      },
      {
        title: 'Mongoose Official Guide: Schemas, Models & Validation',
        url: 'https://mongoosejs.com/docs/guide.html',
        platform: 'Mongoose Official Docs',
        isFree: true,
        type: 'documentation'
      },
      {
        title: 'MongoDB Aggregation Framework Pipeline Quick Reference',
        url: 'https://www.mongodb.com/docs/manual/aggregation/',
        platform: 'MongoDB Official Docs',
        isFree: true,
        type: 'documentation'
      }
    ],
    objectives: [
      'Design efficient schema models with appropriate embedding vs referencing strategies.',
      'Write multi-stage aggregation pipelines (`$match`, `$group`, `$lookup`, `$project`).',
      'Optimize query performance using single, compound, and TTL indexes.',
      'Implement atomic transactions for multi-document operations.'
    ],
    handsOnTasks: [
      'Create compound indexes on a collection and verify query execution plans using `.explain("executionStats")`.',
      'Build an aggregation pipeline that computes average ratings and grouped metrics across related collections.',
      'Implement soft deletion and automated TTL expiration for temporary session tokens.'
    ],
    estimatedHours: 10,
    assessment: [
      {
        question: 'When should you embed subdocuments instead of using references with `ObjectId` in MongoDB?',
        options: [
          'When the related documents are updated millions of times per second.',
          'When data is accessed together (1-to-few relationship) and bounded in size.',
          'When the subdocument exceeds 16MB in size.',
          'When you need foreign key cascades automatically enforced by the database.'
        ],
        answerIndex: 1,
        explanation: 'Embedding is ideal for "1-to-few" relationships where child data is always read alongside the parent and fits well within the 16MB document size limit.'
      },
      {
        question: 'Which aggregation operator is used to join documents from another collection in the same database?',
        options: ['$join', '$lookup', '$merge', '$facet'],
        answerIndex: 1,
        explanation: '`$lookup` performs a left outer join to an unsharded collection in the same database to filter in documents from the "joined" collection.'
      }
    ],
    practicalProject: {
      title: 'E-Commerce Analytics Engine & Aggregation Pipeline',
      objective: 'Design a high-performance MongoDB schema with compound indexes and complex reporting aggregations.',
      acceptanceCriteria: [
        'Mongoose schemas with strict field validations and pre/post hooks.',
        'Optimized compound indexes resulting in IXSCAN rather than COLLSCAN.',
        'Aggregation pipeline returning daily sales summaries and top categories.'
      ],
      suggestedTechnologies: ['MongoDB', 'Mongoose', 'Node.js', 'TypeScript'],
      steps: [
        'Design schemas for Users, Orders, Products, and Reviews.',
        'Seed sample dataset with 10,000+ records to measure query execution times.',
        'Implement aggregation queries for dashboard metrics.',
        'Add compound indexes and verify index hits with `.explain()`.'
      ],
      testingDeploymentTips: [
        'Use `mongodb-memory-server` for reliable, isolated unit/integration tests in CI.',
        'Connect to a free MongoDB Atlas cluster with automated backups.'
      ],
      githubGuidance: 'Include schema design ER diagram and benchmark execution stats before and after indexing.'
    },
    suggestedBulletTemplate: {
      bullet: 'Optimized MongoDB database schema and compound indexes across [N] collections, transitioning full-collection scans to index scans and slashing query latency by [X%].',
      explanation: 'Highlights indexing strategy, execution plan optimization, and concrete percentage latency reduction.'
    }
  },

  docker: {
    skill: 'docker',
    name: 'Docker & Containerization',
    aliases: ['docker', 'containers', 'containerization', 'docker-compose'],
    category: 'devops',
    whyItMatters: 'Guarantees reliable, reproducible application environments from local development through staging and production deployment.',
    essentialForRoles: ['devops engineer', 'backend developer', 'full stack developer'],
    beneficialForRoles: ['software engineer', 'cloud engineer'],
    recommendedProficiency: 'intermediate',
    resources: [
      {
        title: 'Docker Official Get Started Curriculum',
        url: 'https://docs.docker.com/get-started/',
        platform: 'Docker Official Docs',
        isFree: true,
        type: 'documentation'
      },
      {
        title: 'freeCodeCamp: Docker Tutorial for Beginners',
        url: 'https://www.freecodecamp.org/news/what-is-docker-used-for-a-docker-container-tutorial-for-beginners/',
        platform: 'freeCodeCamp',
        isFree: true,
        type: 'tutorial'
      }
    ],
    objectives: [
      'Write production-ready, multi-stage Dockerfiles that minimize image layer size and attack surfaces.',
      'Orchestrate multi-container environments (client, server, database) with Docker Compose.',
      'Manage container networking, persistent volume mounts, and environment variables securely.',
      'Implement non-root user execution for containerized microservices.'
    ],
    handsOnTasks: [
      'Containerize a full-stack React + Express + MongoDB application using multi-stage builds.',
      'Configure Docker healthchecks to monitor container availability and automated restarts.',
      'Optimize image size from 1GB+ down to under 150MB using Node Alpine or distroless images.'
    ],
    estimatedHours: 8,
    assessment: [
      {
        question: 'What is the primary benefit of multi-stage Docker builds?',
        options: [
          'They allow containers to run without Docker installed.',
          'They separate the build environment from the final runtime image, significantly reducing final image size and security vulnerabilities.',
          'They execute Docker commands in parallel across multiple machines.',
          'They automatically compile C++ code to WebAssembly.'
        ],
        answerIndex: 1,
        explanation: 'Multi-stage builds leave behind dev dependencies, compilers, and temporary files in build stages, copying only final production artifacts into a minimal runtime base.'
      }
    ],
    practicalProject: {
      title: 'Full-Stack Multi-Container Staging Environment',
      objective: 'Create a single-command `docker compose up` multi-service stack with production multi-stage Dockerfiles.',
      acceptanceCriteria: [
        'Multi-stage Dockerfile for Node.js API yielding image < 150MB.',
        'Docker Compose networking isolating database from public port exposure.',
        'Persistent volume mounts for MongoDB and automated healthcheck scripts.'
      ],
      suggestedTechnologies: ['Docker', 'Docker Compose', 'Node.js', 'Nginx', 'MongoDB'],
      steps: [
        'Write client multi-stage Dockerfile with Nginx alpine server.',
        'Write server multi-stage Dockerfile with non-root user.',
        'Construct `docker-compose.yml` linking frontend, backend, and MongoDB.',
        'Verify startup, healthchecks, and data persistence across container restarts.'
      ],
      testingDeploymentTips: [
        'Scan Docker images for vulnerabilities using `docker scout` or `trivy`.',
        'Automate container builds on GitHub Actions with container registry publishing.'
      ],
      githubGuidance: 'Include step-by-step instructions to run the entire stack locally with Docker Compose in under 2 minutes.'
    },
    suggestedBulletTemplate: {
      bullet: 'Containerized microservice stack using multi-stage Docker builds and Docker Compose, reducing production image sizes by [X%] and standardizing dev-to-prod deployment parity.',
      explanation: 'Demonstrates container optimization, multi-stage build design, and deployment reproducibility.'
    }
  },

  testing: {
    skill: 'testing',
    name: 'Unit & Integration Testing (Vitest / Jest)',
    aliases: ['testing', 'unit testing', 'integration testing', 'jest', 'vitest', 'cypress', 'tdd'],
    category: 'fundamentals',
    whyItMatters: 'Guarantees software correctness, prevents regressions during refactoring, and ensures mission-critical features work reliably.',
    essentialForRoles: ['software engineer', 'full stack developer', 'frontend developer', 'backend developer'],
    beneficialForRoles: ['qa engineer', 'tech lead'],
    recommendedProficiency: 'intermediate',
    resources: [
      {
        title: 'Vitest Official Documentation: Fast Unit Test Framework',
        url: 'https://vitest.dev/guide/',
        platform: 'Vitest Official Docs',
        isFree: true,
        type: 'documentation'
      },
      {
        title: 'Testing Library: Guiding Principles & Best Practices',
        url: 'https://testing-library.com/docs/guiding-principles',
        platform: 'Testing Library Official',
        isFree: true,
        type: 'documentation'
      }
    ],
    objectives: [
      'Master the AAA (Arrange-Act-Assert) pattern for readable unit tests.',
      'Mock network boundaries, timers, and database operations without leaking state.',
      'Write integration tests verifying complete HTTP request/response lifecycles.',
      'Test user interactions accessible through aria roles using Testing Library.'
    ],
    handsOnTasks: [
      'Write unit tests covering edge cases for an algorithmic scoring rubric.',
      'Test authenticated API routes with Supertest verifying JWT cookies and CSRF headers.',
      'Measure and achieve >85% branch and line coverage with automated coverage reports.'
    ],
    estimatedHours: 8,
    assessment: [
      {
        question: 'According to Testing Library guiding principles, what is the best way to query DOM elements in component tests?',
        options: [
          'By CSS class names (`document.querySelector(".btn-primary")`).',
          'By component internal state names.',
          'By user-facing roles and accessible text (`screen.getByRole("button", { name: /save/i })`).',
          'By private component prop values.'
        ],
        answerIndex: 2,
        explanation: 'Testing Library encourages testing the way users interact with your app: querying by accessible roles and text rather than implementation details like CSS classes.'
      }
    ],
    practicalProject: {
      title: 'Automated Test Suite with CI Coverage Gate',
      objective: 'Implement a comprehensive test suite with unit, integration, and security checks that runs automatically in CI.',
      acceptanceCriteria: [
        'Unit tests for domain logic and integration tests for API endpoints.',
        'Automated code coverage reporting with thresholds set to >80%.',
        'Zero flaky tests with deterministic teardown and isolation.'
      ],
      suggestedTechnologies: ['Vitest', 'Supertest', 'Testing Library', 'GitHub Actions'],
      steps: [
        'Configure Vitest with TypeScript and code coverage provider.',
        'Write unit tests for business utilities and data sanitizers.',
        'Write integration tests for login, registration, and data export.',
        'Create GitHub Actions workflow that blocks PR merges on test failure.'
      ],
      testingDeploymentTips: [
        'Run tests in watch mode during development (`npm test -- --watch`).',
        'Add a coverage badge to your project README.'
      ],
      githubGuidance: 'Document test structure, mocking strategies, and commands for running specific test suites.'
    },
    suggestedBulletTemplate: {
      bullet: 'Implemented automated test suite with [N] unit and integration tests using Vitest and Supertest, expanding test coverage to [X%] and catching regressions prior to production release.',
      explanation: 'Demonstrates test automation discipline, coverage metric, and regression prevention.'
    }
  },

  'ci/cd': {
    skill: 'ci/cd',
    name: 'CI/CD Pipelines & GitHub Actions',
    aliases: ['ci/cd', 'github actions', 'ci', 'cd', 'continuous integration', 'continuous deployment'],
    category: 'devops',
    whyItMatters: 'Automates linting, testing, security audits, and production builds on every pull request, accelerating shipping speed and code quality.',
    essentialForRoles: ['devops engineer', 'software engineer', 'backend developer'],
    beneficialForRoles: ['frontend developer', 'full stack developer'],
    recommendedProficiency: 'intermediate',
    resources: [
      {
        title: 'GitHub Actions Documentation: Quickstart and Workflows',
        url: 'https://docs.github.com/en/actions/quickstart',
        platform: 'GitHub Official Docs',
        isFree: true,
        type: 'documentation'
      }
    ],
    objectives: [
      'Write multi-job GitHub Actions workflow YAML files.',
      'Configure dependency caching (`npm cache`) to cut CI run times in half.',
      'Enforce automated branch protection: tests, linter, and type-checks must pass.',
      'Safely store and inject deployment secrets without credential leakage.'
    ],
    handsOnTasks: [
      'Create a GitHub Actions workflow that runs `npm run lint`, `npm test`, and `npm run build` on every PR.',
      'Implement artifact uploading for test coverage reports.',
      'Add a deploy job that only triggers when main branch tests pass.'
    ],
    estimatedHours: 6,
    assessment: [
      {
        question: 'How should sensitive API keys or credentials be accessed inside a GitHub Actions workflow?',
        options: [
          'Hardcoded directly into the `.github/workflows/ci.yml` file.',
          'Retrieved via `${{ secrets.MY_SECRET_KEY }}` configured in repository secret settings.',
          'Stored in a public `.env` file committed to Git.',
          'Passed as command-line arguments in commit messages.'
        ],
        answerIndex: 1,
        explanation: 'Sensitive credentials must always be stored in encrypted GitHub Secrets and referenced using `${{ secrets.SECRET_NAME }}`.'
      }
    ],
    practicalProject: {
      title: 'Automated CI/CD Quality Pipeline',
      objective: 'Build a production CI/CD pipeline that validates, builds, tests, and deploys a web application.',
      acceptanceCriteria: [
        'Lint, typecheck, and test jobs running on Ubuntu runners.',
        'Dependency caching configured to speed up runs.',
        'Automated deployment to cloud hosting upon merge to main.'
      ],
      suggestedTechnologies: ['GitHub Actions', 'YAML', 'Node.js', 'Vercel / Render'],
      steps: [
        'Create `.github/workflows/verify.yml` with triggers on push and pull_request.',
        'Add matrix testing or parallel lint and test execution steps.',
        'Configure build status badges in README.'
      ],
      testingDeploymentTips: [
        'Test GitHub Action workflows locally using `act` (Docker runner).',
        'Set strict branch protection rules in GitHub repo settings.'
      ],
      githubGuidance: 'Include CI status badge in repository header and document pipeline stages.'
    },
    suggestedBulletTemplate: {
      bullet: 'Configured automated CI/CD pipeline via GitHub Actions with parallel test execution and dependency caching, cutting build times by [X%] and enforcing 100% test pass gates.',
      explanation: 'Highlights pipeline automation, build speed improvement, and branch protection.'
    }
  },

  sql: {
    skill: 'sql',
    name: 'SQL & Relational Databases (PostgreSQL)',
    aliases: ['sql', 'postgresql', 'postgres', 'mysql', 'relational database'],
    category: 'database',
    whyItMatters: 'Relational integrity, ACID transactions, complex JOIN queries, and structured schemas remain the backbone of mission-critical business data.',
    essentialForRoles: ['backend developer', 'full stack developer', 'data engineer', 'software engineer'],
    beneficialForRoles: ['mern developer', 'systems engineer'],
    recommendedProficiency: 'intermediate',
    resources: [
      {
        title: 'PostgreSQL Official Tutorial & Documentation',
        url: 'https://www.postgresql.org/docs/current/tutorial.html',
        platform: 'PostgreSQL Official Docs',
        isFree: true,
        type: 'documentation'
      },
      {
        title: 'freeCodeCamp: Relational Database & SQL Certification',
        url: 'https://www.freecodecamp.org/learn/relational-database/',
        platform: 'freeCodeCamp',
        isFree: true,
        type: 'course'
      }
    ],
    objectives: [
      'Write performant SQL queries with multi-table JOINs, subqueries, and window functions.',
      'Design normalized database schemas (3NF) with primary and foreign key constraints.',
      'Implement ACID transactions with appropriate isolation levels (`SERIALIZABLE`, `READ COMMITTED`).',
      'Optimize queries using B-Tree and GIN indexes with `EXPLAIN ANALYZE`.'
    ],
    handsOnTasks: [
      'Write a query using window functions (`ROW_NUMBER()`, `RANK()`) to retrieve top users per department.',
      'Design a transactional money-transfer script with rollback handling.',
      'Create an index on a foreign key and compare execution plans using `EXPLAIN ANALYZE`.'
    ],
    estimatedHours: 12,
    assessment: [
      {
        question: 'Which SQL clause is used to filter the results of an aggregate function like `COUNT()` or `AVG()`?',
        options: ['WHERE', 'HAVING', 'GROUP BY', 'LIMIT'],
        answerIndex: 1,
        explanation: '`HAVING` filters grouped rows after aggregation, whereas `WHERE` filters individual rows before aggregation occurs.'
      }
    ],
    practicalProject: {
      title: 'Relational Inventory & Financial Ledger System',
      objective: 'Architect a PostgreSQL database with strict foreign key constraints, ACID transaction handling, and reporting queries.',
      acceptanceCriteria: [
        'Normalized schema with foreign key cascades and check constraints.',
        'Transactional ledger verifying debits equal credits before commit.',
        'Analytical queries computing monthly run rate and inventory turnover.'
      ],
      suggestedTechnologies: ['PostgreSQL', 'Node.js / pg', 'TypeScript'],
      steps: [
        'Write migration scripts creating tables, indexes, and constraints.',
        'Implement transactional operations using BEGIN, COMMIT, and ROLLBACK.',
        'Profile query execution plans using `EXPLAIN ANALYZE`.'
      ],
      testingDeploymentTips: [
        'Use Docker for running local PostgreSQL instances for testing.',
        'Test migration rollbacks to verify database schema versioning.'
      ],
      githubGuidance: 'Include DB schema diagram (ERD) and sample queries in SQL files.'
    },
    suggestedBulletTemplate: {
      bullet: 'Designed normalized PostgreSQL database schema with ACID-compliant financial transactions and B-Tree indexing, accelerating reporting query throughput by [X%].',
      explanation: 'Demonstrates relational database design, ACID transaction integrity, and performance tuning.'
    }
  }
};

/**
 * Classifies skills into:
 * - demonstrated: Already demonstrated in resume
 * - missing: Not demonstrated in resume (needs confirmation)
 * - strengthen: Partially demonstrated, could strengthen
 * - optional: Beneficial / competitive edge
 */
export function classifySkillGaps(
  userSkills: string[],
  resumeText: string,
  targetRole: string,
  jobDescription = ''
): ISkillGap[] {
  const normResume = resumeText.toLowerCase();
  const normUserSkills = new Set(userSkills.map(s => s.toLowerCase()));
  const normRole = targetRole.toLowerCase();
  const normJob = jobDescription.toLowerCase();
  const combinedTargetText = `${normRole} ${normJob}`;

  const gaps: ISkillGap[] = [];

  for (const [key, meta] of Object.entries(VERIFIED_SKILLS_CATALOG)) {
    // Check if skill is mentioned or demonstrated in resume
    const inSkillsList = meta.aliases.some(a => normUserSkills.has(a));
    const inResumeText = meta.aliases.some(a => {
      const escaped = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(normResume);
    });
    const hasPracticalContext = meta.aliases.some(a => {
      // Check if mentioned in experience / project context (more than 1 appearance)
      const escaped = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
      const matches = normResume.match(regex);
      return (matches?.length || 0) >= 2;
    });

    // Check relevance to target role or job description
    const isEssential =
      meta.essentialForRoles.some(r => combinedTargetText.includes(r)) ||
      meta.aliases.some(a => combinedTargetText.includes(a));

    const isBeneficial =
      !isEssential &&
      (meta.beneficialForRoles.some(r => combinedTargetText.includes(r)) ||
        meta.aliases.some(a => combinedTargetText.includes(a)));

    // Determine category
    let category: SkillCategory;
    let importance: 'essential' | 'beneficial' = isEssential ? 'essential' : 'beneficial';

    if (inSkillsList && hasPracticalContext) {
      category = 'demonstrated';
    } else if (inSkillsList && !hasPracticalContext) {
      category = 'strengthen';
    } else if (inResumeText && !hasPracticalContext) {
      category = 'strengthen';
    } else if (isEssential) {
      category = 'missing';
    } else if (isBeneficial) {
      category = 'optional';
    } else {
      // General competitive skill for modern tech roles
      category = 'optional';
    }

    // Construct tailored explanations
    let whyItMatters = meta.whyItMatters;
    let jobContext = '';
    let evidenceGap = '';

    if (category === 'demonstrated') {
      evidenceGap = 'Demonstrated in your resume skills and project experience.';
      jobContext = `Aligns with requirements for ${targetRole}.`;
    } else if (category === 'missing') {
      evidenceGap = `Not demonstrated in resume. No verified project or work experience mentioning ${meta.name} was detected.`;
      jobContext = isEssential
        ? `Frequently listed as a required core qualification for ${targetRole} positions.`
        : `Recommended industry qualification for competitive ${targetRole} candidates.`;
    } else if (category === 'strengthen') {
      evidenceGap = `${meta.name} is referenced in your resume, but lacks measurable outcomes, metrics, or detailed bullet points.`;
      jobContext = `Strengthening your practical evidence with a portfolio project will improve your ATS and technical interview ranking.`;
    } else {
      evidenceGap = 'Optional complementary skill that provides a competitive edge in technical screenings.';
      jobContext = `Distinguishes well-rounded ${targetRole} candidates by demonstrating full lifecycle capabilities.`;
    }

    gaps.push({
      skill: meta.name,
      category,
      userProficiencyStatus: category === 'demonstrated' ? 'confirmed_known' : 'unconfirmed',
      importance,
      targetProficiency: meta.recommendedProficiency,
      whyItMatters,
      jobContext,
      evidenceGap,
      confirmedAt: category === 'demonstrated' ? new Date() : undefined,
      learningPath: {
        objectives: meta.objectives,
        resources: meta.resources,
        handsOnTasks: meta.handsOnTasks,
        estimatedHours: meta.estimatedHours,
        checklist: meta.objectives.map((obj, i) => ({
          id: `${key}-chk-${i + 1}`,
          item: obj,
          completed: category === 'demonstrated'
        })),
        assessment: meta.assessment
      },
      practicalProject: {
        ...meta.practicalProject,
        status: category === 'demonstrated' ? 'completed' : 'not_started',
        projectUrl: ''
      },
      suggestedBullet: {
        bullet: meta.suggestedBulletTemplate.bullet,
        explanation: meta.suggestedBulletTemplate.explanation,
        status: 'pending'
      }
    });
  }

  // Sort: missing first (essential then beneficial), then strengthen, optional, demonstrated
  const order: Record<SkillCategory, number> = {
    missing: 1,
    strengthen: 2,
    optional: 3,
    demonstrated: 4
  };

  return gaps.sort((a, b) => {
    if (order[a.category] !== order[b.category]) {
      return order[a.category] - order[b.category];
    }
    if (a.importance === 'essential' && b.importance !== 'essential') return -1;
    if (a.importance !== 'essential' && b.importance === 'essential') return 1;
    return 0;
  });
}

/**
 * Generates weekly milestones adapting to user's study hours and priority gaps
 */
export function generateWeeklyRoadmap(
  skillGaps: ISkillGap[],
  targetRole: string,
  studyHoursPerWeek = 10,
  experienceLevel: 'beginner' | 'intermediate' | 'advanced' = 'intermediate'
): IWeeklyMilestone[] {
  // Focus on missing and strengthen skills
  const priorityGaps = skillGaps.filter(
    g => g.category === 'missing' || g.category === 'strengthen' || g.category === 'optional'
  );

  const activeGaps = priorityGaps.length > 0 ? priorityGaps : skillGaps.slice(0, 4);

  // Group into weekly milestones (typically 4-6 weeks)
  const milestones: IWeeklyMilestone[] = [];
  let currentWeek = 1;

  for (let i = 0; i < activeGaps.length; i += 2) {
    const chunk = activeGaps.slice(i, i + 2);
    const skillsNames = chunk.map(c => c.skill).join(' & ');
    const hours = Math.max(
      studyHoursPerWeek,
      chunk.reduce((acc, c) => acc + (c.learningPath.estimatedHours || 6), 0)
    );

    const topics = chunk.flatMap(c =>
      c.learningPath.objectives.slice(0, 3).map((obj, idx) => ({
        id: `w${currentWeek}-t${idx + 1}-${c.skill.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        title: `${c.skill}: ${obj}`,
        description: `Work through hands-on exercises and documentation for ${c.skill}.`,
        status: 'not_started' as const
      }))
    );

    const primaryProject = chunk[0].practicalProject;

    milestones.push({
      weekNumber: currentWeek,
      theme: `Week ${currentWeek}: ${skillsNames} Mastery for ${targetRole}`,
      topics,
      practicalMilestone: `Implement hands-on milestone for "${primaryProject.title}": ${primaryProject.steps[0] || 'Build baseline module.'}`,
      estimatedHours: hours
    });

    currentWeek++;
  }

  // Cap at 6 weeks for realistic, manageable commitment
  return milestones.slice(0, 6);
}

/**
 * Calculates completion stats and metrics for a learning roadmap
 */
export function calculateRoadmapSummary(roadmap: any) {
  let totalMilestones = 0;
  let completedMilestones = 0;

  for (const week of roadmap.weeklyMilestones || []) {
    for (const topic of week.topics || []) {
      totalMilestones++;
      if (topic.status === 'completed') {
        completedMilestones++;
      }
    }
  }

  const completionPercentage =
    totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

  const confirmedSkillsCount = (roadmap.skillGaps || []).filter(
    (g: any) => g.userProficiencyStatus === 'confirmed_known'
  ).length;

  const projectsCompletedCount = (roadmap.skillGaps || []).filter(
    (g: any) => g.practicalProject?.status === 'completed'
  ).length;

  const pendingBulletsCount = (roadmap.skillGaps || []).filter(
    (g: any) => g.suggestedBullet?.status === 'pending'
  ).length;

  return {
    totalMilestones,
    completedMilestones,
    completionPercentage,
    confirmedSkillsCount,
    projectsCompletedCount,
    pendingBulletsCount
  };
}
