/** The account at goatcounter.com that counts the visits (its name there), also for the page's security policy (vite.config.ts); empty: nothing is counted. */
const ACCOUNT: string = '';
export const COUNTER = ACCOUNT && `https://${ACCOUNT}.goatcounter.com`;
