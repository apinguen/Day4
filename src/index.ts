import { App } from "@slack/bolt";
import { config } from "dotenv";

config();

const app = new App({
    token: process.env.SLACK_BOT_TOKEN!,
    signingSecret: process.env.SLACK_SIGNING_SECRET!,
});

const emojis = [
    'penguin-dance',
    'dancing_penguin',
    'club-penguin-breakdance',
    'penguin-dance-67'
];

let botUserId: string | undefined;

function getEmojis(exclude: string): string[] {
    const pool = emojis.filter((name) => name !== exclude);
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 3);

}

(async () => {
    app.event('member_joined_channel', async ({ event, say}) => {
        if (event.channel === process.env.CHANNEL_ID) {
            await say(`Hello <@${event.user}>! Welcome to ${event.channel}, apinguen's personal channel where you can enjoy all the virtual fish and krill you want 🐧`)
        }
    });

    app.event('reaction_added', async ({event, say, client}) => {
        if (event.user === botUserId) {
            return;
        }

        const emojis = getEmojis(event.reaction)
        
        await Promise.allSettled(
            emojis.map((name) => client.reactions.add({
                "channel": event.item.channel,
                "timestamp": event.item.ts,
                "name": name
            }))
        )
    });

    const auth = await app.client.auth.test();
    botUserId = auth.user_id;

    await app.start(process.env.PORT || 3000);

    app.logger.info('Your Slack bot is running! (id: ${auth.user} (${botUserId})');
})();
