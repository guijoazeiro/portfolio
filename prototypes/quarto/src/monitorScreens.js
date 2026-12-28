import { canvasMap } from './surfaces.js'
import { drawSkills } from './skillsScreen.js'
import { drawPortfolio } from './portfolioScreen.js'
import { drawTerminal } from './terminalScreen.js'

const screens=[drawSkills,drawPortfolio,drawTerminal]

// Each monitor owns its texture. Refresh it only when leaving its focused view.
export function monitorMap(index){
  return canvasMap(1152,648,context=>screens[index](context.canvas))
}
