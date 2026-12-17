// Installed Chrome by default. An explicit executable also permits Chromium.
import {existsSync} from 'node:fs'
const mac='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const exe=process.env.CHROME||(process.platform==='darwin'&&existsSync(mac)?mac:'')
export const chromeLaunch={
 ...(exe?{executablePath:exe}:{channel:'chrome'}),
 headless:true,
 args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']
}
