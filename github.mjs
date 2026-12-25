// Your GitHub contributions, read with the GitHub CLI and the account it is signed in to. No key is kept here.
import { execFile } from 'node:child_process'

const query = `query { viewer { login pullRequests(states: OPEN) { totalCount }
  contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount contributionLevel } } } } } }`
const LEVELS = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE']

export default () => new Promise((done, fail) => execFile('gh', ['api', 'graphql', '-f', 'query=' + query], { windowsHide: true, timeout: 20000 }, (e, out) => {
  if (e) return fail(e)
  try {
    const { login, pullRequests, contributionsCollection: { contributionCalendar: c } } = JSON.parse(out).data.viewer
    const days = c.weeks.flatMap(w => w.contributionDays), counts = days.map(d => d.contributionCount)
    // A day that has only begun does not end a streak.
    let i = counts.length - 1, streak = 0
    if (!counts[i]) i--
    while (i >= 0 && counts[i]) { streak++; i-- }
    done({ login, year: c.totalContributions, today: counts.at(-1), streak, prs: pullRequests.totalCount, from: days[0].date, counts, levels: days.map(d => Math.max(0, LEVELS.indexOf(d.contributionLevel))).join('') })
  } catch (e) { fail(e) }
}))
