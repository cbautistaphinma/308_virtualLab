/**
 * Course catalog: subjects → modules → activities. LABS_ (bottom) flattens it for the engine.
 *
 * Activity fields: id (unique, never change after students start), component, name, type, + content.
 *   component: 'practice' (Let's Practice) | 'reflection' | 'quiz' (Wrap-Up Quiz) | 'project' (Final Project)
 *              Start of Class (attendance) is not an activity: it comes from class-session check-ins.
 *   type 'code': editor with files ['html','css','js'], optional react:true, starter, tasks[].checks, reflection.
 *   type 'form': items[] of {kind:'choice', q, choices} | {kind:'text', q, lines?} | {kind:'url', q}, optional part.
 *               Choice items are scored from the private "Answer Keys" sheet tab (set in the dashboard).
 * Code checks run inside the sandboxed preview after it loads:
 *   {type:'source', match, file?}   regex on raw html (or file:'css'/'js')
 *   {type:'count', sel, min?, max?} {type:'text', sel, match} {type:'style', sel, prop, match}
 *   {type:'console', match}         something the page logged matches
 *   {type:'click', sel, then:{sel, match}}  click an element, then some element's text matches
 */
const WEIGHTS_ = {start: 5, practice: 35, reflection: 15, quiz: 15, project: 30};
const COMPONENTS_ = {start: 'Start of Class', practice: "Let's Practice", reflection: 'Reflection',
  quiz: 'Wrap-Up Quiz', project: 'Final Project'};
const PASSING_ = 80;

const COURSES_ = {
  'ITE 308': {
    title: 'Web Systems and Technologies',
    modules: [
      {n: 1, title: 'Introduction to Web Systems and HTTP & HTTPS Protocols',
        objectives: ['Explain the client-server model and differentiate between HTTP and HTTPS, including request/response structure and status codes.',
          'Describe how TLS/SSL encryption secures data in transit and identify scenarios where HTTPS is required over HTTP.'],
        activities: [
          {
            id: 'ite308-m1-practice1',
            component: 'practice',
            name: "Let's Practice 1.1 · Read an HTTP exchange",
            type: 'form',
            lesson: [
              {h: 'The client-server model', p: 'A **client** (your browser or a mobile app) sends a **request**. A **server** (a computer running web software) sends back a **response**. Every page, image, script and API call is one request and one response.'},
              {h: 'Anatomy of a request', p: 'The first line has the **method** (`GET` reads, `POST` sends data, `PUT` updates, `DELETE` removes), the **path** and the HTTP version. Then come **headers** (`Host`, `Accept`, `Cookie` …), a blank line, and an optional **body**.',
                code: 'GET /enroll/status?id=2026 HTTP/1.1\nHost: portal.school.example\nAccept: text/html\nCookie: session=abc123'},
              {h: 'Anatomy of a response', p: 'The status line carries a **status code**. `2xx` success, `3xx` redirection, `4xx` client error, `5xx` server error. Headers such as `Content-Type` and `Location` tell the browser what it received or where to go next.',
                code: 'HTTP/1.1 302 Found\nLocation: https://portal.school.example/login\nContent-Type: text/html'},
            ],
            items: [
              {part: 'Use the request and response in the lesson', kind: 'choice', q: 'Which HTTP method does the request use?', choices: ['GET', 'POST', 'PUT', 'DELETE']},
              {kind: 'choice', q: 'What kind of answer is status 302?', choices: ['Success', 'Redirection', 'Client error', 'Server error']},
              {kind: 'choice', q: 'Which header tells the browser where to go next?', choices: ['Host', 'Accept', 'Location', 'Cookie']},
              {kind: 'choice', q: 'Why does the server send the browser to an https:// login page?', choices: ['To make the page load faster', 'To protect the login with encryption', 'Because the file was deleted', 'Because the server crashed']},
              {kind: 'text', lines: 4, q: 'Describe, step by step, what the browser does after it receives this response.'},
              {kind: 'text', lines: 3, q: 'Pick two request headers and explain what each one tells the server.'},
            ],
          },
          {
            id: 'ite308-m1-practice2',
            component: 'practice',
            name: "Let's Practice 1.2 · HTTP status cheat sheet page",
            type: 'code',
            objectives: ['Organize the HTTP status code classes in a web page you build yourself.'],
            lesson: [
              {h: 'Status code classes', p: '`1xx` informational, `2xx` success (`200 OK`, `201 Created`), `3xx` redirection (`301 Moved Permanently`, `302 Found`), `4xx` client error (`400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`), `5xx` server error (`500 Internal Server Error`, `503 Service Unavailable`).'},
              {h: 'HTML tables', p: '`<table>` holds rows `<tr>`. Header cells are `<th>`, data cells are `<td>`. Use CSS `border-collapse: collapse` so cell borders merge into single lines.',
                code: '<table>\n  <tr><th>Code</th><th>Meaning</th><th>When you see it</th></tr>\n  <tr><td>200</td><td>OK</td><td>The page loaded</td></tr>\n</table>'},
            ],
            files: ['html', 'css'],
            starter: {
              html: '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <title>HTTP Status Cheat Sheet</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n\n</body>\n</html>\n',
              css: 'body {\n  font-family: system-ui, sans-serif;\n  margin: 24px;\n}\n',
            },
            tasks: [
              {text: 'Add an `<h1>` that says `HTTP Status Cheat Sheet`.', checks: [{type: 'text', sel: 'h1', match: 'http\\s+status'}]},
              {text: 'Add a `<table>` with a header row of at least two `<th>` cells (e.g. Code, Meaning, When you see it).', checks: [{type: 'count', sel: 'table th', min: 2}]},
              {text: 'Add at least five data rows (`<tr>` with `<td>` cells).', checks: [{type: 'count', sel: 'table tr', min: 6}]},
              {text: 'Include the codes `200`, `301`, `404` and `500` in your table.', checks: ['200', '301', '404', '500'].map(c => ({type: 'text', sel: 'td', match: '\\b' + c + '\\b'}))},
              {text: 'Link to one reference page that uses `https://` (for example MDN).', checks: [{type: 'count', sel: 'a[href^="https://"]', min: 1}]},
              {text: 'In style.css, merge the table borders with `border-collapse: collapse`.', checks: [{type: 'style', sel: 'table', prop: 'borderCollapse', match: '^collapse$'}]},
            ],
            reflection: 'Which status code have you personally seen while browsing, and what was happening at the time?',
          },
          {
            id: 'ite308-m1-reflection',
            component: 'reflection',
            name: 'Reflection · Think Back and Think About',
            type: 'form',
            lesson: [{h: 'How to answer', p: 'Write in your own words, 3–5 sentences each. There are no wrong answers; you are graded on thoughtful, specific reflection.'}],
            items: [
              {part: 'Think Back', kind: 'text', lines: 4, q: 'Before this module, what did you think happened when you typed a website address and pressed Enter? What changed in your understanding?'},
              {part: 'Think About', kind: 'text', lines: 4, q: 'Think of a site or app you use (school portal, e-wallet, online shop). What could go wrong if it used HTTP instead of HTTPS?'},
              {kind: 'text', lines: 3, q: 'How will HTTP/HTTPS knowledge help you in your final project?'},
            ],
          },
          {
            id: 'ite308-m1-quiz',
            component: 'quiz',
            name: 'Wrap-Up Quiz · Module 1',
            type: 'form',
            lesson: [{h: 'Before you start', p: 'Ten items covering the client-server model, HTTP requests and responses, status codes, and HTTPS/TLS. Your answers save automatically. Submit once you are done.'}],
            items: [
              {kind: 'choice', q: 'In the client-server model, which side sends the request?', choices: ['The server', 'The client (browser or app)', 'The DNS server', 'The router']},
              {kind: 'choice', q: 'Which part of an HTTP request states the action to perform?', choices: ['Status code', 'Header', 'Method', 'Body']},
              {kind: 'choice', q: 'A browser asks for a page that does not exist on the server. Which status code comes back?', choices: ['200', '301', '404', '500']},
              {kind: 'choice', q: 'Status codes in the 5xx range mean:', choices: ['Success', 'Redirection', 'Client error', 'Server error']},
              {kind: 'choice', q: 'What is the default port for HTTPS?', choices: ['21', '80', '443', '8080']},
              {kind: 'choice', q: 'What does TLS add to HTTP?', choices: ['Faster image loading', 'Encryption, integrity and server authentication', 'Larger page sizes', 'Direct database access']},
              {kind: 'choice', q: 'Which method is normally used to submit a login form?', choices: ['GET', 'POST', 'HEAD', 'OPTIONS']},
              {kind: 'choice', q: 'In the line `HTTP/1.1 301 Moved Permanently`, what is 301?', choices: ['The method', 'The status code', 'The port', 'A header']},
              {kind: 'choice', q: 'Which page MOST needs HTTPS?', choices: ['A public blog post', 'A login page that sends a password', 'A static photo gallery', 'A page with only text']},
              {kind: 'choice', q: 'What does the browser check in a server\'s certificate?', choices: ['That a trusted authority signed it and it matches the domain', 'How fast the page loads', 'The size of the files', 'How many cookies the site uses']},
            ],
          },
        ]},
      {n: 2, title: 'Web Development Environment Setup and Ethical AI-Assisted Development',
        objectives: ['Set up a professional web development environment using Visual Studio Code, Git and GitHub.',
          'Apply responsible and ethical use of AI-assisted development tools.'], activities: []},
      {n: 3, title: 'Responsive Web Design with HTML5, CSS3, and Modern Layout Frameworks',
        objectives: ['Develop responsive and accessible web pages using semantic HTML5 and CSS3.',
          'Apply responsive design principles using Flexbox, CSS Grid and a CSS framework (e.g., Tailwind CSS).'],
        activities: [
          {
            id: 'ite308-sas5',
            component: 'practice',
            name: "Let's Practice · About Me page (HTML warm-up)",
            type: 'code',
            objectives: [
              'Explain what HTTP and HTML are.',
              'Create HTML code with the basic structure, headings and paragraphs.',
            ],
            lesson: [
              {h: 'HyperText Transfer Protocol (HTTP)',
                p: 'HTTP is the protocol the World Wide Web uses. It defines how messages are formatted and sent, and what web servers and browsers do in response. When you type a URL, the browser sends an HTTP request to the web server, and the server sends back the requested page.',
                code: 'GET /AboutMe.html HTTP/1.1\nHost: lab.example\n\nHTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>About Me</h1>'},
              {h: 'HTTP status codes',
                p: 'Every response carries a status code. `200 OK` means the request succeeded. `404 Not Found` means the server cannot find the file: it was moved or deleted, or the URL is wrong. `502 Bad Gateway` means a server in the middle got an invalid response.'},
              {h: 'Markup languages',
                p: 'A markup language annotates a document so the computer understands its structure. HTML separates content (text, images, video) from presentation. Other markup languages: DHTML, XHTML, VoiceXML, LaTeX, XML, KML, MathML, SGML. HTML is guided by the W3C; the current version is HTML5.'},
              {h: 'Basic structure of an HTML document',
                p: '`<!DOCTYPE html>` declares an HTML5 document. `<html>` is the root. `<head>` holds page information, including the `<title>` shown on the browser tab. `<body>` holds everything that appears on the page. Save the file with the `.html` or `.htm` extension.',
                code: '<!DOCTYPE html>\n<html>\n<head>\n<title>index.html</title>\n</head>\n<body>\n<h1>My First Heading</h1>\n<p>My first paragraph.</p>\n</body>\n</html>'},
              {h: 'Headings, paragraphs, line breaks, spaces',
                p: '`<h1>` is the largest, most important heading and `<h6>` the smallest. `<p>` is a paragraph and always starts on a new line. `<br>` is an empty tag (no closing tag) that breaks a line without starting a new paragraph. `&nbsp;` is a non-breaking space: words joined by it stay on the same line, and repeated `&nbsp;` adds extra spaces.',
                code: '<h1>This is heading 1</h1>\n<h6>This is heading 6</h6>\n<p>This is<br>a paragraph<br>with line breaks.</p>\n<p>This is &nbsp;&nbsp;&nbsp; spaced.</p>'},
            ],
            tryIt: 'Change your `<h1>` to a `<p>` and watch the preview, then change it back. What did the heading tag do?',
            files: ['html'],
            starter: {html: '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <title>About Me</title>\n</head>\n<body>\n\n</body>\n</html>\n'},
            tasks: [
              {text: 'Keep the HTML5 structure: `<!DOCTYPE html>`, `<html>`, `<head>` with a `<title>`, and `<body>`.',
                checks: [{type: 'source', match: '<!doctype\\s+html'}, {type: 'count', sel: 'head > title', min: 1}]},
              {text: 'Add the page heading `About Me` using `<h1>`.',
                checks: [{type: 'text', sel: 'h1', match: 'about\\s*me'}]},
              {text: 'Add at least six `<p>` paragraphs: name, address, phone, social media, email and your philosophy in life (fictional details are fine).',
                checks: [{type: 'count', sel: 'body p', min: 6}]},
              {text: 'Use `<br>` inside a paragraph to break a line (for example, a two-line address).',
                checks: [{type: 'count', sel: 'p br', min: 1}]},
              {text: 'Use `&nbsp;` at least once to add spacing that does not break.',
                checks: [{type: 'source', match: '&nbsp;'}]},
              {text: 'Center all content by adding `style="text-align:center"` to `<body>`.',
                checks: [{type: 'style', sel: 'body', prop: 'textAlign', match: '^center$'}]},
            ],
            reflection: 'When you open a web page, what does the browser request and what does the server send back? Name one HTTP status code and what it means.',
          },
        ]},
      {n: 4, title: 'Web Page Lifecycle: HTTP Requests to Dynamic HTML with DOM',
        objectives: ['Trace the full lifecycle of a web page from an HTTP request through parsing, rendering and DOM construction.',
          'Manipulate the DOM using JavaScript to dynamically update HTML content and respond to client-side events.'], activities: []},
      {n: 5, title: 'Front-End Engineering: JavaScript and React in Practice',
        objectives: ['Build reusable UI components using React fundamentals including JSX, props and state management.',
          'Construct interactive user interfaces by composing React components with JavaScript event handling and conditional rendering.'], activities: []},
      {n: 6, title: 'Back-End Engineering: Middleware, Sessions & Database Connectivity',
        objectives: ['Implement server-side middleware functions to handle requests, manage sessions and control application workflow.',
          'Connect a back-end application to a database and perform CRUD operations to build a data-driven web system.'], activities: []},
      {n: 7, title: 'Basic Back-End Integration with API: Connecting React with RESTful APIs',
        objectives: ['Integrate a React front-end with a RESTful API by sending HTTP requests and rendering server-returned data in the UI.',
          'Handle asynchronous API responses and error states to ensure reliable data exchange between client and server.'], activities: []},
      {n: 8, title: 'Client-Side Programming II: React JS DOM & Invoking APIs',
        objectives: ['Implement React hooks (useState, useEffect) to manage component lifecycle and trigger API calls on state change.',
          'Synchronize UI state with live API data by managing loading, success and error responses within a React component tree.'], activities: []},
      {n: 9, title: 'Authentication & Authorization: Sessions, Cookies, OAuth, and JWT',
        objectives: ['Implement session-based and token-based authentication (JWT, OAuth) to verify user identity in a web application.',
          'Distinguish between authentication and authorization and design server-side access-control logic to protect application routes.'], activities: []},
      {n: 10, title: 'WebSocket for Real-Time Communication',
        objectives: ['Implement WebSocket connections on both client and server sides to establish persistent, bidirectional communication channels.',
          'Compare WebSocket and HTTP communication models and justify when real-time data exchange is appropriate for a given use case.'], activities: []},
      {n: 11, title: 'User Account Management: Roles, Permissions, and Account Security',
        objectives: ['Design and implement a role-based access control (RBAC) system that enforces user permissions across application features.',
          'Apply secure account management practices such as account lockout, password policies and audit logging to protect user data.'], activities: []},
      {n: 12, title: 'Secure Data Handling: Input Validation, Hashing, and Encryption',
        objectives: ['Apply server-side input validation techniques to sanitize user data and prevent injection-based attacks.',
          'Implement password hashing and data encryption to protect sensitive information stored and transmitted within a web application.'], activities: []},
      {n: 13, title: 'Code with Conscience: Ethics, Privacy & Defense in React',
        objectives: ['Evaluate the ethical and privacy implications of data-handling decisions in React applications using privacy-by-design principles.',
          'Apply design thinking principles in refining application features that balance user experience, data minimization and regulatory compliance in web development.'], activities: []},
      {n: 14, title: 'Web Systems Portfolio: Building & Presenting Your Digital Defense Showcase',
        objectives: ['Develop and deploy a full-stack web application that integrates front-end, back-end, API and authentication components.',
          'Collaborate effectively using GitHub, Agile practices, Kanban boards and project management tools.',
          'Present the portfolio project to peers using structured design thinking documentation that articulates technical decisions and security rationale.'], activities: []},
    ],
  },
  'ITE 400': {
    title: 'System Integration and Architecture',
    modules: [
      {n: 1, title: 'Periodical 1 · Foundations of System Integration (Days 1–8)',
        objectives: ['Recall computer organization, algorithms and flowcharts and relate them to system integration.',
          'Identify system integration roles, approaches and requirements.'],
        activities: [
          {
            id: 'ite400-day7',
            component: 'quiz',
            name: 'Wrap-Up Quiz · 1st Periodical Quiz (Day 7)',
            type: 'form',
            objectives: ['Recall the concepts from the activity sheets of Day 2 to Day 6.'],
            lesson: [
              {h: 'Before you start', p: 'Coverage: Activity Sheets Day 2 to Day 6. Answer every item. Your answers save automatically; you can leave and come back while the quiz is open. Submit once you are done; you cannot change answers after submitting.'},
            ],
            items: [
              {part: 'I. Multiple choice', kind: 'choice', q: 'In the Skills Building activity, what is the name of the class?', choices: ['CashFlow', 'Cashregister', 'CashRegister', 'Cashieringsystem']},
              {kind: 'choice', q: 'Which of the following is the instance of the class of the cash register program in the Skills Building activity?', choices: ['Data1', 'data2', 'x', 'a –a']},
              {kind: 'choice', q: 'It refers to the pieces with a variety of behaviors that, when assembled together, create a:', choices: ['Software', 'design', 'System Design', 'None in the lists']},
              {kind: 'choice', q: 'Refers to the process by which multiple individual subsystems or sub-components are combined into one all-encompassing larger system, allowing the subsystems to function together.', choices: ['Information Management', 'Integration', 'Design', 'System Integration and Architecture']},
              {kind: 'choice', q: 'These are major kinds of information systems allowing organizations to integrate different systems into one organization-wide application with an integrated database management system.', choices: ['ERP', 'Start-ups', 'Design', 'None in the lists']},
              {kind: 'choice', q: 'Which of the following is a pseudocode?', choices: ['x+=1;', 'x = (int)(Math.random()+6);', 'void x(){ }', 'display x variable']},
              {kind: 'choice', q: 'It is the step-by-step way to solve the problem.', choices: ['Procedure', 'Flowchart', 'Algorithm', 'Codes']},
              {kind: 'choice', q: 'Composed of different shapes to show the instruction of the data.', choices: ['Flowchart', 'Algorithm', 'Program', 'Process']},
              {kind: 'choice', q: 'It explains the program in a graphical way.', choices: ['Process', 'Validation', 'Multi purpose', 'Flowchart']},
              {kind: 'choice', q: 'Which of the following statements is part of the process task in flowcharting?', choices: ['Int[] x = new int(4);', 'display the data', 'let b = factorial(x)', 'None of the above']},
              {kind: 'choice', q: 'What is the first step in the SI approach?', choices: ['Data Gathering', 'Planning', 'Maintenance', 'None of the above']},
              {kind: 'choice', q: 'Which of the following is a low-level programming language?', choices: ['Java', 'Ruby', 'Python', 'Assembly Language']},
              {kind: 'choice', q: 'According to Google, the engineering process of bringing together the component sub-systems into one system is:', choices: ['System Storage', 'Maintenance', 'System Integration', 'None of the above']},
              {kind: 'choice', q: 'Which of the following programming syntax describes data gathering?', choices: ['Data = 2,3,4,4', 'Int[] data = (2,34,5,5);', 'Int[] data = {2,3,5,5};', 'None of the above']},
              {kind: 'choice', q: 'This step in the SI approach refers to the workflow of the product; it follows the company standards and is ready for modification.', choices: ['Maintenance', 'Implementation', 'System Integration', 'None of the above']},
              {part: 'II. Identification', kind: 'choice', q: 'Communication between IT systems occurs through ______.', choices: ['Interfaces', 'Enterprise Application Integration', 'UN/EDIFACT', 'Extensible Markup Language', 'Unified Model Language']},
              {kind: 'choice', q: 'It incorporates methods, concepts and tools for the classification, connection and coordination of applications within organizations.', choices: ['Interfaces', 'Enterprise Application Integration', 'UN/EDIFACT', 'Extensible Markup Language', 'Unified Model Language']},
              {kind: 'choice', q: 'XML stands for:', choices: ['Interfaces', 'Enterprise Application Integration', 'UN/EDIFACT', 'Extensible Markup Language', 'Unified Model Language']},
              {kind: 'choice', q: 'UML stands for:', choices: ['Interfaces', 'Enterprise Application Integration', 'UN/EDIFACT', 'Extensible Markup Language', 'Unified Model Language']},
              {kind: 'choice', q: '______ is an international standard for electronic data exchange in administration, economics and transportation, which includes rules and message types.', choices: ['Interfaces', 'Enterprise Application Integration', 'UN/EDIFACT', 'Extensible Markup Language', 'Unified Model Language']},
              {part: 'III. Enumeration', kind: 'text', lines: 6, q: 'What are the 6 SI integration requirements? (one per line)'},
              {kind: 'text', lines: 3, q: 'What are the types of information system? (one per line)'},
              {kind: 'text', lines: 3, q: 'Give at least 3 approaches in system integration. (one per line)'},
            ],
          },
        ]},
    ],
  },
};

/** Flattened activity list used by the engine. */
const LABS_ = [];
Object.keys(COURSES_).forEach(subject => COURSES_[subject].modules.forEach(m => m.activities.forEach(a => {
  LABS_.push(Object.assign({}, a, {subject, module: m.n, tag: 'Module ' + m.n, title: m.title,
    subtitle: a.name, objectives: a.objectives || m.objectives, lesson: a.lesson || []}));
})));
