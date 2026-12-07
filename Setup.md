# ITE 308 virtual lab setup

Give students the **GitHub Pages URL** to open the lesson, video, and HTML editor. Use the **Apps Script URL ending in `/exec`** as the submission endpoint in GitHub. Google Sheets stores the HTML, reflection, learner ID, section, timestamp, and receipt for instructor review.

## 1. Prepare GitHub Pages

1. In your GitHub repository, place the contents of **Virtual Lab** at the root of the **main** branch. Check that **.github/workflows/pages.yml** is present. Keep the course PDFs outside the repository.
2. Open **Settings → Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**.

## 2. Connect the class spreadsheet

1. In your school Google account, create a spreadsheet named **ITE 308 Virtual Lab**. Open **Extensions → Apps Script**.
2. Replace the default Code.gs contents with the supplied Code.gs. The GitHub Pages setup needs only **Code.gs** in Apps Script. The Pages workflow publishes the HTML and video.
3. Save. Select **setupLab_** from the function list and click **Run**. Authorize spreadsheet access. The function creates the **SAS 5 submissions** tab and remembers this spreadsheet for the web app.
4. Choose **Deploy → New deployment → Web app**. Execute as **Me** (the spreadsheet owner) and select access restricted to your school domain if available. Deploy and copy the URL ending in **/exec**. Keep the spreadsheet private to instructional staff.

## 3. Publish and verify

1. In the GitHub repository, open **Settings → Secrets and variables → Actions → Variables**. Create a repository variable named **APPS_SCRIPT_URL** and paste the deployed **/exec** URL. Leaving the variable empty publishes a practice-only lab.
2. Open **Actions → Publish ITE 308 lab → Run workflow**, select **main**, and run it. Open the **github-pages** deployment URL when the workflow succeeds.
3. Test from a student school account. Open the Pages URL, play the video, edit the HTML, enter a test learner ID and section, add a reflection, and select **Submit to instructor**. Google opens a new tab with the receipt after saving.
4. Match the receipt to the **Receipt** column in **SAS 5 submissions**. Confirm the row contains the submitted HTML and reflection. Resubmit the unchanged draft and verify that the receipt and row count stay the same. Share the **Pages URL** with the class.

## Update an existing deployment

- For lesson or video changes, push the updated files to **main**. The Pages workflow publishes them.
- For backend changes, update **Code.gs** in Apps Script, then choose **Deploy → Manage deployments → Edit → New version → Deploy**.
- If the **/exec** URL changes, update **APPS_SCRIPT_URL** and rerun the Pages workflow.

## Local practice

Keep **Index.html** and **SAS5-demo.mp4** together and open **Index.html** in a browser. Students can practice and download **AboutMe.html** locally. Use the Pages URL for class submissions.

Each changed submission receives a new receipt. Learner IDs and sections are student-entered. The instructor reviews the HTML and reflection in the sheet. On shared computers, use a separate browser profile or a private window per student and close it after use.

[Google Apps Script web app deployment](https://developers.google.com/apps-script/guides/web)
