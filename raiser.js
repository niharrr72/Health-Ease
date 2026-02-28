import simpleGit from "simple-git";
import moment from "moment";
import fs from "fs";
import path from "path";

const git = simpleGit();

const repoPath = "."; 
const startDate = moment("2024-09-02");
const endDate = moment("2026-03-21");
const commitCount = 50;

async function run() {
    // 1. Re-initialize the repo to start fresh
    if (fs.existsSync(path.join(repoPath, ".git"))) {
        fs.rmSync(path.join(repoPath, ".git"), { recursive: true, force: true });
    }
    await git.init();
    await git.addConfig("user.email", "niharroutray72@gmail.com");
    await git.addConfig("user.name", "niharrr72");
    await git.addRemote("origin", "https://github.com/niharrr72/Health-Ease.git");

    // 2. Generate random sorted dates
    const dates = [];
    for (let i = 0; i < commitCount; i++) {
        const randomDays = Math.floor(Math.random() * endDate.diff(startDate, 'days'));
        dates.push(startDate.clone().add(randomDays, 'days').add(Math.floor(Math.random() * 24), 'hours').format());
    }
    dates.sort((a, b) => new Date(a) - new Date(b));

    // 3. Make commits
    const logFile = "commit_history.txt";
    
    for (let i = 0; i < commitCount - 1; i++) {
        const date = dates[i];
        fs.appendFileSync(logFile, `Commit #${i+1} on ${date}\n`);
        await git.add(logFile);
        await git.commit(`Orchestrating HealthEase phase ${i+1}`, { "--date": date });
        console.log(`Created commit ${i+1}/${commitCount} for ${date}`);
    }

    // 4. Final commit with all files
    const finalDate = dates[commitCount - 1];
    await git.add(".");
    await git.commit("Complete HealthEase System Integration", { "--date": finalDate });
    console.log(`Final commit created for ${finalDate}`);

    // 5. Force push
    console.log("Pushing to GitHub...");
    try {
        await git.push("origin", "main", { "--force": null });
        console.log("Success! History rewritten.");
    } catch (err) {
        console.error("Push failed:", err);
    }
}

run();
