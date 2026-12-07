# CITE Virtual Lab — setup guide (ITE 308, ITE 400 and future subjects)

There is **one virtual lab for all your subjects**: one Google Sheet, one deployment and one link. You don't build anything in the sheet by hand. The code creates every tab, makes you the teacher, and everything else (opening labs, answer keys, grading, grade export) happens in the teacher dashboard.

**How students access it:** they open the link and sign in with their **@phinmaed.com** Google account. The lab finds them in the student directory (the **Roster** tab). It then shows only the subjects in their *Subject Enrollment* (ITE 308, ITE 400 or both, with a tab per subject) and only the labs or quizzes you have opened. Anyone not in the directory, or using a personal Gmail, is blocked.

Do every step while signed in to your **@phinmaed.com** Google account.

## 1. Upload the ready-made sheet (2 minutes)

1. Open Google Drive and choose **New → File upload**. Pick `Documents/ITE 308/CITE Virtual Lab.xlsx`, which already contains your student directory as the **Roster** tab.
2. Open the uploaded file and choose **File → Save as Google Sheets**. Use that Google Sheets copy from now on. You can delete the .xlsx in Drive.
3. Keep the sheet **private**. Don't share it with students: the lab reads and writes it on your behalf, and it holds the answer keys.

> The row highlighted in red (Valdez, Cris Henson V.) has no email or enrollment. Fill them in, or that student can't sign in.

## 2. Add the code and run setup (5 minutes)

1. In the sheet, open **Extensions → Apps Script**.
2. Create these 5 files and paste each one's contents from the `Virtual Lab/apps-script/` folder. In the left panel, **+ → Script** makes a `.gs` file and **+ → HTML** makes an HTML file; type the name without the extension.

   | Apps Script file | Paste from |
   |---|---|
   | `Code` (already there; replace its content) | `apps-script/Code.gs` |
   | `Labs` (Script) | `apps-script/Labs.gs` |
   | `Index` (HTML) | `apps-script/Index.html` |
   | `Styles` (HTML) | `apps-script/Styles.html` |
   | `App` (HTML) | `apps-script/App.html` |

3. Click **Save** (💾). In the toolbar's function list, choose **setupLab** and click **Run**. Click **Review permissions**, pick your account and click **Allow**.
4. The execution log shows something like `Ready. Teacher: you@phinmaed.com. Students in Roster: 22.` Setup has now created the **Teachers**, **Assignments**, **Lab Media**, **Answer Keys** and **Submissions** tabs and added you as teacher.

## 3. Deploy (2 minutes)

1. Click **Deploy → New deployment**. Under **Select type** (⚙️), choose **Web app**.
2. Set **Execute as: Me** and **Who has access: Anyone within PHINMA Education**.
3. Click **Deploy** and copy the **Web app URL**, which ends in `/exec`. This is the class link.
4. Open the link yourself. You should see the **Teacher dashboard**.

## 4. Everything else happens in the dashboard

| You want to… | Do this |
|---|---|
| Switch subject | **Subject** box at the top of the left menu |
| Take attendance (Start of Class 5%) | **Live class → Start class check-in**. Show the 4-digit code; students enter it on their course page |
| See who is working right now | **Live class**: green = typing in an activity, amber = online but idle, grey = offline. Refreshes every 15 s; click a student to open their work |
| Grade new work immediately | **Live class → To grade → Grade**, or **Submissions** → pick an activity |
| See final grades | **Gradebook**: syllabus weights (Effortful 55%, Mastery 45%), red below 80%, **Export to spreadsheet** |
| Open a module or activity | **Modules** → **Open all** for a whole module, or tick **Open to students** per activity, set **Due**, then **Save** |
| Set a quiz answer key | **Modules** → quiz → **Answer key** → pick a letter per item → **Save answer key** (Module 1 keys are in `ITE 308/Answer Keys - PRIVATE.md`) |
| Add a lesson video | Upload the video to Drive and set **Share → General access → PHINMA Education → Viewer**. Paste the link on the activity in **Modules**, then **Save video** |
| See it as a student | **Preview as student** (nothing is saved) |
| Change students | Edit the **Roster** tab (or paste a newer directory), then **Class list → Reload class list** |
| Add a co-teacher | Add their email in the **Teachers** tab (the only other sheet edit you'll ever make) |

## 5. Test once before class

1. Open SAS 5 (ITE 308) and Day 7 (ITE 400), and set the Day 7 answer key.
2. Ask one student enrolled in both subjects to open the link. They should see ITE 400 / ITE 308 tabs and both cards.
3. They edit, wait about 30 seconds (or click **Save now**), then **Submit** (click twice to confirm).
4. In **Submissions**, grade it. The student sees the grade and feedback on their card.

## 6. Share the link with students

Post the `/exec` link in your class group chat with this message:

> Open the CITE Virtual Lab: <link>. Sign in with your **@phinmaed.com** account (not personal Gmail). You'll see your subjects and the labs that are open. Your work saves automatically. After you submit, it's locked until I grade or return it.

## Rules students should know

- Drafts save automatically every 30 seconds and when they leave the page. They are also kept in the browser if the internet drops.
- After submitting, the work is locked until you grade it or return it.
- Late submissions (after the due date) are accepted and marked **Late**.
- Quiz answers are scored against your key. Students see ✓/✗ only after you grade.

## Updating the code later

Paste the changed files into Apps Script and Save. Then go to **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. The link stays the same.

## Troubleshooting

| Message | Fix |
|---|---|
| "Use your @phinmaed.com account" | The student is signed in with personal Gmail. Use a private window or switch accounts. |
| "not on the class list" | The email is missing or misspelled in Roster. |
| "enrollment is blank" | Fill in Subject Enrollment for that student. |
| "Tab … column … must be …" | A header in row 1 of a tab was changed. Restore it, or delete the tab and run **setupLab** again. |
| "The lab is not set up yet" | Run **setupLab** again from the Apps Script editor. |
| Student sees no labs | The lab isn't ticked **Open**, or the subject is missing from their enrollment. |
| Quiz shows "No answer key yet" | Set it in **Labs & schedule → Answer key**. You can grade before or after. |
