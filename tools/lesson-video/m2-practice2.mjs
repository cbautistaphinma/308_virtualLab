// Demo video: ITE 308 · Module 2 · Let's Practice 2.2 (filmed on git-sim.html, a simulated VS Code with real git output)
import { pathToFileURL, fileURLToPath } from 'node:url'
const PAGE = fileURLToPath(new URL('./git-sim.html', import.meta.url))
const cmd = async (c, text, after = 900) => { await c.ev('sim.focusCmd()'); await c.type(text + '\n', 17); await c.sleep(after) }
const edit = async (c, text) => { await c.ev('sim.focusEditor()'); await c.type(text, 24) }
export default {
  title: "ITE 308 · Module 2 · Let's Practice 2.2 · Your first repository on GitHub",
  file: "M2 Let's Practice 2.2 - demo",
  url: pathToFileURL(PAGE).href,
  scenes: [
    {card: {kicker: 'ITE 308 · Module 2 · Demonstration', title: "Let's Practice 2.2 · Your first repository on GitHub", sub: 'Create your GitHub account, track the clinic booking site with Git, then publish it.'},
      say: "Let's Practice two point two. In this demonstration, you will create your GitHub account, start the Git repository for our clinic appointment-booking site, make three commits, and publish them to GitHub."},
    {step: ['Step 1', 'Create your GitHub account'],
      say: 'First, you need a GitHub account. Go to github dot com, slash signup. Enter your email and a strong password, then pick a professional username, because it will appear on your resume. Choose Philippines, and click Continue.',
      act: async c => {
        await c.ev('sim.browser("signup")'); await c.sleep(600)
        await c.click('css:#su-email'); await c.ev('sim.focus("#su-email")'); await c.type('juan.dc@example.com', 18)
        await c.click('css:#su-pass'); await c.ev('sim.focus("#su-pass")'); await c.type('clinic-Booking-2026', 20)
        await c.click('css:#su-user'); await c.ev('sim.focus("#su-user")'); await c.type('juan-dc', 14)
        await c.sleep(500); await c.click('css:#su-go')
      }},
    {step: ['Step 1', 'Confirm your email, then turn on 2FA'],
      say: 'GitHub emails you a code. Type it in to confirm your address. After you sign in, set up two-factor authentication with an authenticator app. GitHub requires it for anyone who contributes code.',
      act: async c => {
        await c.ev('sim.browser("verify")'); await c.sleep(900)
        for (const [i, d] of [...'40719253'].entries()) { await c.ev(`(() => { const b = document.querySelectorAll('.code8 input')[${i}]; b.focus(); b.value = '${d}' })()`); await c.sleep(260) }
        await c.sleep(400); await c.click('css:#vf-go'); await c.sleep(700); await c.ev('sim.browser("dash")'); await c.move('css:.gh-av', 10, 10)
      }},
    {step: ['Overview', 'Editor, terminal, and the four places'],
      say: 'Now open Visual Studio Code. This screen is a simulation, but every command prints real Git output. On the left is the Explorer. At the bottom is the terminal. Across the top are the four places your code lives: the working directory, the staging area, the local repository, and GitHub.',
      act: async c => { await c.ev('sim.browser(null)'); await c.move('css:#exp', 120, 60); await c.ring('css:#exp'); await c.sleep(3600); await c.move('css:#termwrap', 300, 60); await c.ring('css:#termwrap'); await c.sleep(2400); await c.move('css:#places', 400, 50); await c.ring('css:#places') }},
    {step: ['Step 2', 'git init, then create a README.md'],
      say: 'Open the clinic booking folder and type git init. That turns the folder into a repository. Then create a README.md file, and run git status. The README.md is untracked, shown in red. It exists only in the working directory.',
      act: async c => { await c.click('css:#cmd'); await cmd(c, 'git init'); await cmd(c, 'echo "# Clinic Booking" > README.md', 600); await cmd(c, 'git status', 600); await c.move('css:.pl[data-k=work]', 120, 40) }},
    {step: ['Step 3', 'git add: choose what goes in the next commit'],
      say: 'Now run git add README.md, and check git status again. The file is now green, under changes to be committed. It moved to the staging area.',
      act: async c => { await cmd(c, 'git add README.md', 500); await cmd(c, 'git status', 600); await c.move('css:.pl[data-k=stage]', 120, 40) }},
    {step: ['Step 4', 'git commit: save a snapshot'],
      say: 'Commit it with a clear message: git commit, dash m, Add README. Git saves the snapshot in your local repository and gives it a short ID.',
      act: async c => { await cmd(c, 'git commit -m "Add README"', 900); await c.move('css:.pl[data-k=local]', 120, 40); await c.ring('css:.pl[data-k=local]') }},
    {step: ['Step 5', 'Add the home page, then commit'],
      say: 'Create index dot html with the heading Clinic Booking, and save with Control S. Then add it and commit it with the message: Add home page.',
      act: async c => {
        await c.ev('sim.openFile("index.html")'); await c.move('css:#editor', 160, 40); await c.sleep(300)
        await edit(c, '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <title>Clinic Booking</title>\n</head>\n<body>\n  <h1>Clinic Booking</h1>\n</body>\n</html>\n')
        await c.ev('sim.save()'); await c.sleep(500)
        await cmd(c, 'git add index.html', 400); await cmd(c, 'git commit -m "Add home page"', 600)
      }},
    {step: ['Step 6', 'Change a tracked file: git commit -am'],
      say: 'Add a paragraph with the clinic hours and save. Git status shows index dot html as modified, in red: the change is not staged yet. Because Git already tracks this file, git commit dash a m stages and commits it in one step.',
      act: async c => {
        await c.ev('sim.caret("</h1>\\n")'); await c.move('css:#editor', 260, 175)
        await c.type('  <p>Open Monday to Saturday, 8:00 AM to 5:00 PM</p>\n', 24); await c.ev('sim.save()'); await c.sleep(500)
        await cmd(c, 'git status', 1600); await cmd(c, 'git commit -am "Add clinic hours"', 600)
      }},
    {step: ['Step 7', 'Read the history'],
      say: 'Run git log, dash dash oneline. You see three commits, newest first. Good messages say what each commit does, so a team lead can read the history at a glance.',
      act: async c => { await cmd(c, 'git log --oneline', 600); await c.move('css:#term', 200, 220); await c.ring('css:#termwrap') }},
    {step: ['Step 8', 'Create the repository on GitHub'],
      say: 'Back in the browser, click the plus button at the top right, then New repository.',
      act: async c => { await c.ev('sim.browser("dash")'); await c.sleep(500); await c.click('css:#plus'); await c.ev('sim.menu()'); await c.sleep(900); await c.click('css:#mi-new'); await c.sleep(500); await c.ev('sim.browser("newrepo")') }},
    {step: ['Step 8', 'Name it, keep it Public, no README'],
      say: 'Name it clinic booking, and add a short description. Keep it Public so your instructor can see it. Leave Add a README file unchecked, because you already have one. Then click Create repository.',
      act: async c => {
        await c.click('css:#nr-name'); await c.ev('sim.focus("#nr-name")'); await c.type('clinic-booking', 14); await c.ev('sim.avail()')
        await c.click('css:#nr-desc'); await c.ev('sim.focus("#nr-desc")'); await c.type('Clinic appointment booking site for ITE 308', 26)
        await c.move('css:#nr-readme', 8, 10); await c.ring('css:#nr-readme'); await c.sleep(2200); await c.click('css:#nr-go'); await c.sleep(600); await c.ev('sim.browser("setup")')
      }},
    {step: ['Step 9', 'Copy the push commands'],
      say: 'GitHub now shows a quick setup page. You already have a repository on your computer, so use the last box: push an existing repository from the command line. Click the copy button.',
      act: async c => { await c.move('css:#qs-push', 300, 30); await c.ring('css:#qs-push'); await c.sleep(3600); await c.click('css:#qs-copy') }},
    {step: ['Step 10', 'git push, and sign in the first time'],
      say: 'Paste the commands into the terminal: add the remote called origin, make sure the branch is main, then push. The first time, Git Credential Manager asks you to sign in. Click Sign in with your browser, and approve it. GitHub does not accept your account password here.',
      act: async c => {
        await c.ev('sim.browser(null)')
        await cmd(c, 'git remote add origin https://github.com/juan-dc/clinic-booking.git', 400)
        await cmd(c, 'git branch -M main', 400); await cmd(c, 'git push -u origin main', 600)
        await c.move('css:#gcm', 220, 60); await c.ring('css:#gcm'); await c.sleep(3800)
        await c.click('css:#gcm-go'); await c.sleep(700); await c.ev('sim.gcm(false)'); await c.ev('sim.browser("authdone")'); await c.sleep(3400)
        await c.ev('sim.browser(null)'); await c.ev('sim.auth()'); await c.sleep(600)
        await c.move('css:.pl[data-k=remote]', 120, 40); await c.ring('css:.pl[data-k=remote]')
      }},
    {step: ['Done', 'Three commits on GitHub'],
      say: 'Refresh the repository page. Your three commits, both files, and your README.md are now on GitHub. In the activity, paste this repository link and your git log output, then submit.',
      act: async c => { await c.ev('sim.browser("repo")'); await c.sleep(600); await c.move('css:#rp-commits', 30, 10); await c.ring('css:.files'); await c.sleep(3000); await c.move('css:#br-url', 200, 12); await c.ring('css:#br-url') }},
    {card: {kicker: 'Up next', title: "Let's Practice 2.3 · Using AI coding assistants ethically", sub: 'Judge five real situations, then review a piece of AI-generated code.'},
      say: "That's it. Next, in Let's Practice two point three, you will learn to use AI coding assistants responsibly.", tail: 1.2},
  ],
}
