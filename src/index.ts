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

const PENGUIN_API = 'https://penguin.sjsharivker.workers.dev/api'
const KEYWORD = 'penguin'

let botUserId: string | undefined;

function getEmojis(exclude: string): string[] {
    const pool = emojis.filter((name) => name !== exclude);
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 3);

}
interface PenguinResponse {
    img: string;
    species?: string;
}

async function fetchPenguin(): Promise<{ img: string; species: string}> {
    const url = new URL(PENGUIN_API);
    
    const res = await fetch(url);
    const data = (await res.json()) as Partial<PenguinResponse>;
    return { img: data.img ?? 'error', species: data.species ?? 'error'};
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

    app.message(KEYWORD, async ({ message, say, logger }) => {
        const thread_ts = message.ts;

        try {
            const { img, species } = await fetchPenguin();
            const altText = `A ${species} penguin`;

            await say({
                text: `🐧 ${altText}`,
                thread_ts,
                blocks: [
                    {
                        type: 'image',
                        image_url: img,
                        alt_text: altText,
                    }
                ]
            })
        } catch (err) {
            logger.error("Couldn't post penguin picture", err);
        }
    })

    const auth = await app.client.auth.test();
    botUserId = auth.user_id;

    await app.start(process.env.PORT || 3000);

    app.logger.info('Your Slack bot is running! (id: ${auth.user} (${botUserId})');
})();
