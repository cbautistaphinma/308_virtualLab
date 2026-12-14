/**
 * Teaching slides: SLIDES_[subject][module number] = list of slides, shown in the lab and exported to .pptx
 * (tools/slides/export.mjs). Off for students until the teacher turns on "Students can view" in Modules.
 *
 * Slide fields: k (layout, default 'content'), h (heading).
 *   Teacher only, never sent to students: say (the script to speak; [brackets] = what to do), notes (teaching tips).
 *   'title'   {h, sub, points}       opening slide; points = the module's goals
 *   'content' any of p, points, code, table {head, rows}, visual (a DIAGRAMS name in App.html), tip
 *             visual + shot: which step (1-based) the .pptx picture shows; default = last step
 *   'ask'     {h: question, choices?, answer (index), why}   class question; the answer appears on "Show answer"
 * Text uses the same `code` and **bold** marks as lessons. This repo is public: never put quiz answers here, script and notes included.
 */
const SLIDES_ = {
  'ITE 308': {
    1: [
      {k: 'title', h: 'How the web works: HTTP and HTTPS', sub: 'Introduction to Web Systems and HTTP & HTTPS Protocols',
        points: ['Explain what happens between a tap and a page', 'Read an HTTP request and response', 'Say what HTTPS protects, and what it does not'],
        say: 'Good day, everyone. Today we look at what really happens when you open a website. You do this a hundred times a day, but very few people can explain it. By the end of this session you can explain what happens between a tap and a page, read a real HTTP message, and say what HTTPS protects and what it does not. You will use this in every module, up to your final project.',
        notes: 'About 60 minutes with the live demo. Before class: open the lab, open a second tab with DevTools on the Network panel, and test that curl works on the projector laptop. Tell the class they will use these skills in every module, up to the final project.'},
      {k: 'ask', h: 'You tap **Book** on a clinic website and nothing happens. Where could the problem be?',
        why: 'Anywhere on the path: the phone\'s connection, DNS, the request itself, the server or its database. HTTP messages tell you which one.',
        say: 'Imagine this. You are booking a check-up on a clinic website. You tap Book, and nothing happens. Where could the problem be? Talk to your seatmate for one minute, then give me your answers. [Wait, and write the answers on the board.] Good. The problem could be anywhere on the path: your connection, DNS, the request, the server or its database. Today you will learn how to find out which one.',
        notes: 'Give pairs one minute, then collect answers on the board in three columns: phone, network, server. Do not correct yet. Come back to this list on the status code slide and ask which column 4xx and 5xx belong to.'},
      {h: 'The Internet and the Web are not the same', p: 'The **Web** is one service that runs on top of the **Internet**.',
        table: {head: ['Layer', 'What it does', 'Example'], rows: [['Physical network', 'Carries the signal', 'Undersea cables, fibre, cell towers'],
          ['Internet (IP)', 'Addresses and routes packets', '`142.250.66.110`'], ['Web (HTTP)', 'Requests and responses for pages', '`GET /index.html`']]},
        tip: 'Email, online games and video calls also use the Internet, but they are not the Web.',
        say: 'Many people say Internet and Web as if they are the same thing. They are not. The physical network carries the signal: cables, fibre, cell towers. The Internet gives every device an address and moves the packets. The Web runs on top of that, and it speaks HTTP. So when you play an online game or make a video call, you are using the Internet, but not the Web. Can you give me one more example?',
        notes: 'Ask: "When your load runs out but the Wi-Fi works, which layer changed?" (The physical network and your route; the Web is the same.) Common mix-up: students say "walang Internet" when only one website is down.'},
      {h: 'One tap, many steps', visual: 'request-flow',
        tip: 'Each step can be slow or can fail: DNS lookup, connection, request, response, rendering.',
        say: 'Let us follow one tap. Your browser has a name, but it needs a number, so it asks DNS. Think of a phone book: you know the name, you need the number. Then it connects to the server, sends a request, and gets a response. Watch each step as I move through it. [Click › for each step.] Any one of these can be slow, and any one can fail.',
        notes: 'Step through with the › button instead of Play so you can talk at each stop. Use the phone book comparison for DNS: you know the name, you need the number. Ask a student to say which step fails when the browser shows "This site can\'t be reached" (usually DNS or the connection, before any HTTP is sent).'},
      {h: 'Reading a URL', visual: 'url-anatomy',
        tip: 'Anyone can see what comes after `?` in history, logs and shared links. Never put a password there.',
        say: 'A URL looks like one long text, but every part has a job. The scheme says how to talk. The host says which server. The path says which page or data. After the question mark, we pass extra values. [Click › for each part.] Remember this: what comes after the question mark is saved in your history and in server logs. So never put a password there.',
        notes: 'After stepping through, open any site the class uses and let a student name each part of its real address. Point out that the host is read from right to left when checking for fakes: in `gcash.com.login-verify.net` the real domain is login-verify.net.'},
      {h: 'The request: what the browser asks', code: 'POST /api/bookings HTTP/1.1\nHost: clinic.example.ph\nContent-Type: application/json\n\n{"slot": "9:30 AM", "patient": "Ana Reyes"}',
        points: ['**Method** and **path** on the first line', '**Headers**: extra information, one per line', 'A blank line, then the **body** (the data)', '`GET` reads, `POST` creates, `PUT` and `PATCH` update, `DELETE` removes'],
        say: 'This is what your browser sends when you tap Book. It is only text. Look at the first line: POST is the method, and the path tells the server what we want. Next are the headers, with extra information. Then a blank line, then the body, which is the data. What is the patient\'s name in this request? [Wait for the answer.] Right, Ana Reyes. You can already read HTTP.',
        notes: 'Cover the bullets first and ask the class to label the code: What does the app want? Which server? What data is sent? Then ask what a GET for the list of bookings would look like (GET /api/bookings, no body).'},
      {h: 'The response: what the server answers', code: 'HTTP/1.1 409 Conflict\nContent-Type: application/json\nCache-Control: no-store\n\n{"error": "The 9:30 AM slot is already taken"}',
        points: ['**Status line** first: version, code, reason', '**Headers** describe the reply', 'The **body** holds the page or the data'],
        tip: 'Developers read the status code first, then the body.',
        say: 'Now the server answers. Look at the first line: 409 Conflict. The request arrived, but someone else already booked the 9:30 slot. The headers describe the reply, and the body explains the problem. If you were building this app, what would you show the patient? [Take two answers.] Not the words Error 409. Show a clear message, and the slots that are still free.',
        notes: 'This is the answer to the previous slide\'s request when someone else booked first. Ask: "What should the app show the patient?" (A clear message and the remaining slots, not "Error 409".) They will build exactly this in Module 8.'},
      {h: 'Status codes: read the first digit', visual: 'status-classes', shot: 1,
        tip: '4xx: the request must change. 5xx: the developers must fix the server.',
        say: 'You do not need to memorise every code. Read the first digit. Two means it worked. Three means it moved. Four means the request has a problem. Five means the server has a problem. [Click › for each group.] Now look at our list on the board. Which of these would be a four, and which would be a five? And if the request never reached the server, there is no code at all.',
        notes: 'Go back to the board list from the opening question and mark which problems would show 4xx, 5xx, or no status at all (no connection). A request that never reached the server has no status code.'},
      {k: 'ask', h: 'A student opens `/grades/9999` and gets **404**. The same page for `/grades/12` works. What do you check first?',
        choices: ['Restart the server', 'Whether record 9999 exists and the link is right', 'The Wi-Fi router', 'The TLS certificate'], answer: 1,
        why: 'The server answered, so the network and the certificate work. A 404 says that this path or ID was not found.',
        say: 'Here is a real situation. One student\'s grade page gives 404, but another page on the same site works. What do you check first? Raise one finger for A, two for B, three for C, four for D. [Count the votes and ask one student to explain.] The answer is B. The server replied, so the network is fine and the certificate is fine. It only says: I cannot find this record.',
        notes: 'Vote by raised fingers (1 to 4), then let one student defend each choice before you show the answer. The key idea: getting any status code proves that the connection works.'},
      {h: 'HTTP has no memory', points: ['Each request stands alone: HTTP is **stateless**', 'The server does not remember your last click', '**Cookies** and **sessions** add memory, so a site knows you are logged in'],
        tip: 'You will build sessions yourself in Module 6.',
        say: 'HTTP has no memory. Imagine a carinderia where a different cashier serves you every time. Nobody remembers your order, so you show your number stub each time. On the Web, that stub is a cookie. Because of cookies and sessions, a site knows that you are still logged in. In Module 6, you will build this yourself.',
        notes: 'Comparison: a carinderia where a different cashier serves you each time. You must show your number stub again at every visit; the stub is the cookie. Ask what would happen to a shopping cart if nothing carried that stub.'},
      {h: 'HTTP versions: same messages, faster delivery', visual: 'http-versions',
        tip: 'Methods, headers and status codes stay the same in every version.',
        say: 'HTTP has several versions. The messages are the same; what changes is how they travel. In the old way, files wait in line. In the newer versions, many files travel at the same time. [Click › for each step.] This matters here, because many people use mobile data, and one lost packet should not stop the whole page. Your code does not change.',
        notes: 'Keep this short. The point is why versions matter here: many users are on mobile data, and one slow or lost packet should not hold up every file. In the demo you will show the Protocol column (h2, h3).'},
      {h: 'HTTPS: HTTP inside an encrypted tunnel', visual: 'tls-handshake',
        tip: 'The keys are agreed on before any HTTP is sent.',
        say: 'HTTPS is HTTP inside an encrypted tunnel. Before any data is sent, the browser and the server agree on secret keys, and the server shows its certificate. [Click › slowly for each step.] Now think of free mall Wi-Fi. What can the person beside you see? With plain HTTP, everything you send. With HTTPS, they may know which site you visit, but they cannot read the page or your password.',
        notes: 'Step through slowly. Ask: "On free mall Wi-Fi, what can the person beside you see?" With HTTPS: which site you visit, usually, but not the page, the form data or the password. With plain HTTP: everything.'},
      {h: 'Encrypted does not mean honest', points: ['HTTPS proves you reached **that domain**, not that its owner is honest', 'Phishing sites get certificates too: always read the domain name', 'The **Data Privacy Act** (RA 10173) expects reasonable security for personal data'],
        tip: 'A clinic form that sends health details over plain HTTP puts patients at risk.',
        say: 'Be careful here. Encrypted does not mean honest. Who has received a fake bank or e-wallet message? [Wait for hands.] Many of those links also use HTTPS. The connection is private, but you are talking privately to a scammer. So always read the domain name. And when you build a form that collects personal data, the Data Privacy Act expects you to protect it. HTTPS is the minimum.',
        notes: 'Ask who has received a fake bank or e-wallet text message. Most of those links use HTTPS. Chrome replaced the padlock with a settings icon because people read the padlock as "safe". Connect RA 10173 to their final project: any form with names or phone numbers needs HTTPS.'},
      {h: 'Live demo: watch real traffic', code: 'curl -i https://api.github.com/users/octocat',
        points: ['Open DevTools → **Network**, then reload a page', 'Click one request: find its method, status and headers', 'Turn on the **Protocol** column: `h2` or `h3`?', 'Run the command and find the same parts'],
        say: 'Now let us see real traffic. I open DevTools, go to Network, and reload the page. Every line is one request. I click one. Where is the method? Where is the status? [Let students point.] Now I turn on the Protocol column: is it h2 or h3? Last, I run this command in the terminal. Same parts, only text. Who wants to try?',
        notes: 'About 10 minutes. Right-click the Network table header to turn on Protocol. On Windows PowerShell, type curl.exe so that the real curl runs. If the lab network blocks api.github.com, use any site in DevTools. Let a student drive while you ask questions.'},
      {h: 'What to remember', points: ['The Internet is the network; the Web is HTTP running on it', 'DNS finds the server, then the browser sends a request', 'First digit: 2 worked, 3 moved, 4 fix the request, 5 fix the server', 'HTTPS = HTTP + TLS: private, unchanged, from the real domain'],
        tip: 'Next: read the Lesson, then start Let\'s Practice 1.1.',
        say: 'Let us close with four things. The Internet is the network, and the Web runs on it. DNS finds the server, then the browser sends a request. The first digit of the status code tells you where the problem is. And HTTPS keeps the connection private, but it does not make a site honest. Before you go, tell me one thing HTTPS does not protect you from. Then open the lab and start Let\'s Practice 1.1.',
        notes: 'Exit question, one sentence each: "What is one thing HTTPS does not protect you from?" Then have everyone open Let\'s Practice 1.1 before they leave, so sign-in problems show up now.'},
    ],
  },
};
