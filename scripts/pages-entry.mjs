// Keep the local build intact. Only the Pages deployment ships a public entry page.
import {renameSync, mkdirSync, writeFileSync} from "node:fs"
if (process.env.GITHUB_ACTIONS === "true" && process.env.GITHUB_WORKFLOW === "Deploy AccessPulse US to GitHub Pages") {
  const landing = "<!doctype html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<meta name=\"robots\" content=\"noindex,nofollow,noarchive\">\n<meta name=\"referrer\" content=\"no-referrer\">\n<meta http-equiv=\"refresh\" content=\"0; url=https://tianliao.me/members/g72/\">\n<title>密码专区 · Tian Liao</title>\n<style>body{font:17px/1.7 system-ui,sans-serif;margin:16vh auto;padding:20px;max-width:26rem;color:#17233f}a{color:#324fd0}</style>\n</head>\n<body><main><h1>密码专区</h1><p>本项目已迁至 Tian Liao 密码专区。</p><a href=\"https://tianliao.me/members/g72/\">继续访问 →</a></main></body>\n</html>\n"
  renameSync("dist", ".member-build")
  mkdirSync("dist")
  for (const name of ["index.html","404.html"]) writeFileSync("dist/"+name,landing)
}
