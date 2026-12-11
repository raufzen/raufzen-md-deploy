import { fileURLToPath } from 'url';
import path, { dirname } from 'path';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
import fs from 'fs';
import axios from 'axios';
const GITHUB_USERNAME = 'stormfiber';
/**
 * Save credentials from a session source into session/creds.json
 * Supported formats:
 *   - base64:<base64 encoded creds.json>
 *   - https://...        (raw creds.json URL)
 *   - <gist id>          (legacy RAUFZEN session id)
 * @param {string} txt
 */
async function SaveCreds(txt) {
    const sessionDir = path.join(process.cwd(), 'session');
    const credsPath = path.join(sessionDir, 'creds.json');
    const value = String(txt || '').trim();
    try {
        let data;
        if (value.startsWith('base64:')) {
            data = Buffer.from(value.slice(7), 'base64').toString('utf8');
        }
        else if (/^https?:\/\//i.test(value)) {
            const response = await axios.get(value);
            data = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
        }
        else {
            const gistId = value.replace('RAUFZEN/RAUFZEN MD BOT_', '');
            const gistUrl = `https://gist.githubusercontent.com/${GITHUB_USERNAME}/${gistId}/raw/creds.json`;
            const response = await axios.get(gistUrl);
            data = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
        }
        JSON.parse(data);
        if (!fs.existsSync(sessionDir)) {
            fs.mkdirSync(sessionDir, { recursive: true });
        }
        fs.writeFileSync(credsPath, data);
    }
    catch (error) {
        console.error('❌ Error downloading or saving credentials:', error.message);
        throw error;
    }
}
export default SaveCreds;
