/**
 * Lab catalog for every subject. Each lab: id (unique), subject ('ITE 308'), tag ('SAS 5', 'Day 7'), type:
 *   'code' — HTML/CSS editor with live preview and auto-checks (tasks[].checks)
 *   'form' — quiz / written work (items[]: {kind:'choice', q, choices} or {kind:'text', q, lines?}, optional part)
 *            Choice items are auto-scored from the private "Answer Keys" sheet tab; text items are teacher-graded.
 * Code-lab checks run in the browser against the rendered page:
 *   {type:'source', match, file?}     regex on the raw HTML (or CSS when file:'css')
 *   {type:'count', sel, min?, max?}   number of elements matching a CSS selector
 *   {type:'text', sel, match}         some matching element's text matches the regex
 *   {type:'style', sel, prop, match}  some matching element's computed style matches the regex
 * Inline `code` in task/lesson text is written with backticks.
 */
const LABS_ = [
  {
    id: 'ite308-sas5',
    subject: 'ITE 308',
    tag: 'SAS 5',
    type: 'code',
    title: 'HTTP and HTML',
    subtitle: 'Build your About Me page',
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
  {
    id: 'ite400-day7',
    subject: 'ITE 400',
    tag: 'Day 7',
    type: 'form',
    title: 'System Integration and Architecture',
    subtitle: '1st Periodical Quiz',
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
];
