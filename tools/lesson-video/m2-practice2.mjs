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
    {card: {kicker: 'ITE 308 · Module 2 · Demonstration', title: "Let's Practice 2.2 · Your first repository on GitHub", sub: 'Track the clinic booking site with Git, then publish it to GitHub.'},
      say: "Let's Practice two point two. In this demonstration, you will start the Git repository for our clinic appointment-booking site, make three commits, and publish them to GitHub."},
    {step: ['Overview', 'Editor, terminal, and the four places'],
      say: 'This screen is a simulation of Visual Studio Code, but every command prints real Git output. On the left is the Explorer. At the bottom is the terminal. Across the top are the four places your code lives: the working directory, the staging area, the local repository, and GitHub.',
      act: async c => { await c.move('css:#exp', 120, 60); await c.ring('css:#exp'); await c.sleep(3400); await c.move('css:#termwrap', 300, 60); await c.ring('css:#termwrap'); await c.sleep(2400); await c.move('css:#places', 400, 50); await c.ring('css:#places') }},
    {step: ['Step 1', 'git init, then create a README'],
      say: 'Open the clinic booking folder and type git init. That turns the folder into a repository. Then create a README file, and run git status. The README is untracked, shown in red. It exists only in the working directory.',
      act: async c => { await c.click('css:#cmd'); await cmd(c, 'git init'); await cmd(c, 'echo "# Clinic Booking" > README.md', 600); await cmd(c, 'git status', 600); await c.move('css:.pl[data-k=work]', 120, 40) }},
    {step: ['Step 2', 'git add: choose what goes in the next commit'],
      say: 'Now run git add README dot md, and check git status again. The file is now green, under changes to be committed. It moved to the staging area.',
      act: async c => { await cmd(c, 'git add README.md', 500); await cmd(c, 'git status', 600); await c.move('css:.pl[data-k=stage]', 120, 40) }},
    {step: ['Step 3', 'git commit: save a snapshot'],
      say: 'Commit it with a clear message: git commit, dash m, Add README. Git saves the snapshot in your local repository and gives it a short ID.',
      act: async c => { await cmd(c, 'git commit -m "Add README"', 900); await c.move('css:.pl[data-k=local]', 120, 40); await c.ring('css:.pl[data-k=local]') }},
    {step: ['Step 4', 'Add the home page, then commit'],
      say: 'Create index dot html with the heading Clinic Booking, and save with Control S. Then add it and commit it with the message: Add home page.',
      act: async c => {
        await c.ev('sim.openFile("index.html")'); await c.move('css:#editor', 160, 40); await c.sleep(300)
        await edit(c, '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <title>Clinic Booking</title>\n</head>\n<body>\n  <h1>Clinic Booking</h1>\n</body>\n</html>\n')
        await c.ev('sim.save()'); await c.sleep(500)
        await cmd(c, 'git add index.html', 400); await cmd(c, 'git commit -m "Add home page"', 600)
      }},
    {step: ['Step 5', 'Change a tracked file: git commit -am'],
      say: 'Add a paragraph with the clinic hours and save. Git status shows index dot html as modified, in red: the change is not staged yet. Because Git already tracks this file, git commit dash a m stages and commits it in one step.',
      act: async c => {
        await c.ev('sim.caret("</h1>\\n")'); await c.move('css:#editor', 260, 175)
        await c.type('  <p>Open Monday to Saturday, 8:00 AM to 5:00 PM</p>\n', 24); await c.ev('sim.save()'); await c.sleep(500)
        await cmd(c, 'git status', 1600); await cmd(c, 'git commit -am "Add clinic hours"', 600)
      }},
    {step: ['Step 6', 'Read the history'],
      say: 'Run git log, dash dash oneline. You see three commits, newest first. Good messages say what each commit does, so a team lead can read the history at a glance.',
      act: async c => { await cmd(c, 'git log --oneline', 600); await c.move('css:#term', 200, 220); await c.ring('css:#termwrap') }},
    {step: ['Step 7', 'Create the repository on GitHub'],
      say: 'On GitHub, click New repository, name it clinic booking, keep it public, and do not add a README, because you already have one. GitHub then shows the commands to push an existing repository.',
      act: async c => { await c.ev('sim.gh(true)'); await c.move('css:#gh', 260, 120); await c.ring('css:#gh'); await c.sleep(4200); await c.move('css:#gh code', 120, 8) }},
    {step: ['Step 8', 'git push: publish your commits'],
      say: 'Copy those three commands into the terminal: add the remote called origin, make sure the branch is main, then push. The first time, Git Credential Manager opens a browser to sign you in. GitHub does not accept your account password here.',
      act: async c => {
        await c.ev('sim.gh(false)')
        await cmd(c, 'git remote add origin https://github.com/juan-dc/clinic-booking.git', 400)
        await cmd(c, 'git branch -M main', 400); await cmd(c, 'git push -u origin main', 1200)
        await c.move('css:.pl[data-k=remote]', 120, 40); await c.ring('css:.pl[data-k=remote]')
      }},
    {step: ['Done', 'Three commits on GitHub'],
      say: 'Refresh the repository page: your three commits and both files are now on GitHub. In the activity, paste this repository link and your git log output, then submit.',
      act: async c => { await c.ev('sim.gh(true)'); await c.move('css:#gh .bar', 400, 14); await c.ring('css:#gh') }},
    {card: {kicker: 'Up next', title: "Let's Practice 2.3 · Using AI coding assistants ethically", sub: 'Judge five real situations, then review a piece of AI-generated code.'},
      say: "That's it. Next, in Let's Practice two point three, you will learn to use AI coding assistants responsibly.", tail: 1.2},
  ],
}
