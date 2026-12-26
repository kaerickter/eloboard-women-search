import https from 'node:https';
import nextReview from '../idle-review.cjs';
import {createRequire} from 'node:module';
import {getRecordBot, recordAnswer, RECORD_CHANNEL} from './record-bot.mjs';

const require = createRequire(import.meta.url);
const {SoopChat, SoopChatEvent} = require('soop-extension');

// The upstream package disables TLS certificate checks. Always replace that agent.
export function createSoopConnection({userId, password, channelId = RECORD_CHANNEL}) {
  const chat = new SoopChat({streamerId: channelId, login: {userId, password}});
  chat.createAgent = () => new https.Agent({rejectUnauthorized: true});
  return chat;
}

export class RecordChatWorker {
  constructor(pool, {userId = process.env.SOOP_BOT_USER_ID,
    password = process.env.SOOP_BOT_PASSWORD, connect = createSoopConnection,
    pollMs = 30000, clock = () => Date.now()} = {}) {
    this.pool = pool;
    this.userId = userId;
    this.password = password;
    this.connect = connect;
    this.pollMs = pollMs;
    this.clock = clock;
    this.status = {configured: Boolean(userId && password), state: 'paused', lastError: null,
      lastConnectedAt: null, lastReplyAt: null};
    this.chat = null;
    this.timer = null;
    this.running = false;
    this.closed = false;
    this.ready = false;
    this.lastSentAt = 0;
    this.seen = new Map();
    this.queue = Promise.resolve();
  }

  start() {
    if (this.timer || this.closed) return;
    this.timer = setInterval(() => void this.check(false), this.pollMs);
    this.timer.unref?.();
    void this.check();
  }

  async stopChat() {
    const chat = this.chat;
    this.chat = null;
    this.ready = false;
    if (!chat) return;
    chat.stopPingInterval?.();
    chat.ws?.close?.();
    chat._connected = false;
    chat._entered = false;
    this.status.state = 'paused';
  }

  async check(force = true) {
    if (this.closed) return;
    if (!this.status.configured) {
      this.status.state = 'credentials-needed';
      return;
    }
    if (this.running) {
      if (force) this.refreshPending = true;
      return;
    }
    this.running = true;
    try {
      // Explicit settings changes refresh immediately. Commands still check live data.
      if (force || !(this.clock() < this.settingsUntil)) {
        this.settingsUntil = 0;
        this.botEnabled = (await getRecordBot(this.pool)).enabled;
        if (this.closed) return;
        this.settingsUntil = nextReview(this.clock());
      }
      if (!this.botEnabled) {
        await this.stopChat();
        this.status.state = this.status.configured ? 'paused' : 'credentials-needed';
        return;
      }
      if (this.chat?.ws?.readyState === 1 && this.ready) return;
      await this.stopChat();
      if (this.closed) return;
      this.status.state = 'connecting';
      const chat = this.connect({userId: this.userId, password: this.password});
      this.chat = chat;
      chat.on(SoopChatEvent.CHAT, message => void this.onMessage(message, chat));
      chat.on(SoopChatEvent.ENTER_CHAT_ROOM, () => {
        if (this.chat !== chat) return;
        this.ready = true;
        this.status.state = 'connected';
        this.status.lastConnectedAt = new Date().toISOString();
        this.status.lastError = null;
      });
      chat.on(SoopChatEvent.DISCONNECT, () => {
        if (this.chat === chat) {
          this.ready = false;
          this.status.state = 'disconnected';
        }
      });
      await chat.connect();
      if (chat.ws) chat.ws.onerror = () => {
        if (this.chat === chat) {
          this.ready = false;
          this.status.state = 'connection-error';
          chat.stopPingInterval?.();
        }
      };
    } catch (error) {
      await this.stopChat();
      this.status.state = 'retrying';
      this.status.lastError = String(error?.message || error).slice(0, 180);
    } finally {
      this.running = false;
      if (this.refreshPending) {
        this.refreshPending = false;
        void this.check();
      }
    }
  }

  async onMessage(message, chat = this.chat) {
    if (!this.ready || this.chat !== chat || !message?.comment ||
      String(message.userId || '').toLowerCase() === String(this.userId || '').toLowerCase()) return;
    const command = String(message.comment).trim();
    if (!/^![^\s!]{1,40}$/u.test(command)) return;
    const now = this.clock(), key = `${message.userId}:${command}`;
    if (now - (this.seen.get(key) || 0) < 5000) return;
    this.seen.set(key, now);
    if (this.seen.size > 500) for (const [name, at] of this.seen)
      if (now - at > 60000) this.seen.delete(name);
    this.queue = this.queue.catch(() => {}).then(async () => {
      if (!this.ready || this.chat !== chat) return;
      const state = await getRecordBot(this.pool);
      const answer = recordAnswer(command, state);
      if (!answer || !state.enabled) return;
      const delay = 1500 - (this.clock() - this.lastSentAt);
      if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
      if (!this.ready || this.chat !== chat) return;
      if (await chat.sendChat(answer)) {
        this.lastSentAt = this.clock();
        this.status.lastReplyAt = new Date().toISOString();
      }
    }).catch(error => {
      this.status.lastError = String(error?.message || error).slice(0, 180);
    });
    await this.queue;
  }

  async close() {
    this.closed = true;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    await this.stopChat();
  }
}
