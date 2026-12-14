/**
 * Teaching slides: SLIDES_[subject][module number] = list of slides, shown in the lab and exported to .pptx
 * (tools/slides/export.mjs). Off for students until the teacher turns on "Students can view" in Modules.
 *
 * Slide fields: k (layout, default 'content'), h (heading), notes (teacher only: the server never sends them to students).
 *   'title'   {h, sub, points}       opening slide; points = the module's goals
 *   'content' any of p, points, code, table {head, rows}, visual (a DIAGRAMS name in App.html), tip
 *             visual + shot: which step (1-based) the .pptx picture shows; default = last step
 *   'ask'     {h: question, choices?, answer (index), why}   class question; the answer appears on "Show answer"
 * Text uses the same `code` and **bold** marks as lessons. This repo is public: never put quiz answers here, notes included.
 */
const SLIDES_ = {
  'ITE 308': {
    1: [
      {k: 'title', h: 'How the web works: HTTP and HTTPS', sub: 'Introduction to Web Systems and HTTP & HTTPS Protocols',
        points: ['Explain what happens between a tap and a page', 'Read an HTTP request and response', 'Say what HTTPS protects, and what it does not'],
        notes: 'About 60 minutes with the live demo. Before class: open the lab, open a second tab with DevTools on the Network panel, and test that curl works on the projector laptop. Tell the class they will use these skills in every module, up to the final project.'},
      {k: 'ask', h: 'You tap **Book** on a clinic website and nothing happens. Where could the problem be?',
        why: 'Anywhere on the path: the phone\'s connection, DNS, the request itself, the server or its database. HTTP messages tell you which one.',
        notes: 'Give pairs one minute, then collect answers on the board in three columns: phone, network, server. Do not correct yet. Come back to this list on the status code slide and ask which column 4xx and 5xx belong to.'},
      {h: 'The Internet and the Web are not the same', p: 'The **Web** is one service that runs on top of the **Internet**.',
        table: {head: ['Layer', 'What it does', 'Example'], rows: [['Physical network', 'Carries the signal', 'Undersea cables, fibre, cell towers'],
          ['Internet (IP)', 'Addresses and routes packets', '`142.250.66.110`'], ['Web (HTTP)', 'Requests and responses for pages', '`GET /index.html`']]},
        tip: 'Email, online games and video calls also use the Internet, but they are not the Web.',
        notes: 'Ask: "When your load runs out but the Wi-Fi works, which layer changed?" (The physical network and your route; the Web is the same.) Common mix-up: students say "walang Internet" when only one website is down.'},
      {h: 'One tap, many steps', visual: 'request-flow',
        tip: 'Each step can be slow or can fail: DNS lookup, connection, request, response, rendering.',
        notes: 'Step through with the › button instead of Play so you can talk at each stop. Use the phone book comparison for DNS: you know the name, you need the number. Ask a student to say which step fails when the browser shows "This site can\'t be reached" (usually DNS or the connection, before any HTTP is sent).'},
      {h: 'Reading a URL', visual: 'url-anatomy',
        tip: 'Anyone can see what comes after `?` in history, logs and shared links. Never put a password there.',
        notes: 'After stepping through, open any site the class uses and let a student name each part of its real address. Point out that the host is read from right to left when checking for fakes: in `gcash.com.login-verify.net` the real domain is login-verify.net.'},
      {h: 'The request: what the browser asks', code: 'POST /api/bookings HTTP/1.1\nHost: clinic.example.ph\nContent-Type: application/json\n\n{"slot": "9:30 AM", "patient": "Ana Reyes"}',
        points: ['**Method** and **path** on the first line', '**Headers**: extra information, one per line', 'A blank line, then the **body** (the data)', '`GET` reads, `POST` creates, `PUT` and `PATCH` update, `DELETE` removes'],
        notes: 'Cover the bullets first and ask the class to label the code: What does the app want? Which server? What data is sent? Then ask what a GET for the list of bookings would look like (GET /api/bookings, no body).'},
      {h: 'The response: what the server answers', code: 'HTTP/1.1 409 Conflict\nContent-Type: application/json\nCache-Control: no-store\n\n{"error": "The 9:30 AM slot is already taken"}',
        points: ['**Status line** first: version, code, reason', '**Headers** describe the reply', 'The **body** holds the page or the data'],
        tip: 'Developers read the status code first, then the body.',
        notes: 'This is the answer to the previous slide\'s request when someone else booked first. Ask: "What should the app show the patient?" (A clear message and the remaining slots, not "Error 409".) They will build exactly this in Module 8.'},
      {h: 'Status codes: read the first digit', visual: 'status-classes', shot: 1,
        tip: '4xx: the request must change. 5xx: the developers must fix the server.',
        notes: 'Go back to the board list from the opening question and mark which problems would show 4xx, 5xx, or no status at all (no connection). A request that never reached the server has no status code.'},
      {k: 'ask', h: 'A student opens `/grades/9999` and gets **404**. The same page for `/grades/12` works. What do you check first?',
        choices: ['Restart the server', 'Whether record 9999 exists and the link is right', 'The Wi-Fi router', 'The TLS certificate'], answer: 1,
        why: 'The server answered, so the network and the certificate work. A 404 says that this path or ID was not found.',
        notes: 'Vote by raised fingers (1 to 4), then let one student defend each choice before you show the answer. The key idea: getting any status code proves that the connection works.'},
      {h: 'HTTP has no memory', points: ['Each request stands alone: HTTP is **stateless**', 'The server does not remember your last click', '**Cookies** and **sessions** add memory, so a site knows you are logged in'],
        tip: 'You will build sessions yourself in Module 6.',
        notes: 'Comparison: a carinderia where a different cashier serves you each time. You must show your number stub again at every visit; the stub is the cookie. Ask what would happen to a shopping cart if nothing carried that stub.'},
      {h: 'HTTP versions: same messages, faster delivery', visual: 'http-versions',
        tip: 'Methods, headers and status codes stay the same in every version.',
        notes: 'Keep this short. The point is why versions matter here: many users are on mobile data, and one slow or lost packet should not hold up every file. In the demo you will show the Protocol column (h2, h3).'},
      {h: 'HTTPS: HTTP inside an encrypted tunnel', visual: 'tls-handshake',
        tip: 'The keys are agreed on before any HTTP is sent.',
        notes: 'Step through slowly. Ask: "On free mall Wi-Fi, what can the person beside you see?" With HTTPS: which site you visit, usually, but not the page, the form data or the password. With plain HTTP: everything.'},
      {h: 'Encrypted does not mean honest', points: ['HTTPS proves you reached **that domain**, not that its owner is honest', 'Phishing sites get certificates too: always read the domain name', 'The **Data Privacy Act** (RA 10173) expects reasonable security for personal data'],
        tip: 'A clinic form that sends health details over plain HTTP puts patients at risk.',
        notes: 'Ask who has received a fake bank or e-wallet text message. Most of those links use HTTPS. Chrome replaced the padlock with a settings icon because people read the padlock as "safe". Connect RA 10173 to their final project: any form with names or phone numbers needs HTTPS.'},
      {h: 'Live demo: watch real traffic', code: 'curl -i https://api.github.com/users/octocat',
        points: ['Open DevTools → **Network**, then reload a page', 'Click one request: find its method, status and headers', 'Turn on the **Protocol** column: `h2` or `h3`?', 'Run the command and find the same parts'],
        notes: 'About 10 minutes. Right-click the Network table header to turn on Protocol. On Windows PowerShell, type curl.exe so that the real curl runs. If the lab network blocks api.github.com, use any site in DevTools. Let a student drive while you ask questions.'},
      {h: 'What to remember', points: ['The Internet is the network; the Web is HTTP running on it', 'DNS finds the server, then the browser sends a request', 'First digit: 2 worked, 3 moved, 4 fix the request, 5 fix the server', 'HTTPS = HTTP + TLS: private, unchanged, from the real domain'],
        tip: 'Next: read the Lesson, then start Let\'s Practice 1.1.',
        notes: 'Exit question, one sentence each: "What is one thing HTTPS does not protect you from?" Then have everyone open Let\'s Practice 1.1 before they leave, so sign-in problems show up now.'},
    ],
  },
};
