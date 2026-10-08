"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fastify_1 = __importDefault(require("fastify"));
const dotenv_1 = __importDefault(require("dotenv"));
const redis_1 = require("@upstash/redis");
dotenv_1.default.config();
const app = (0, fastify_1.default)({ logger: true });
const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new redis_1.Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN
    })
    : null;
app.get('/health', async () => {
    return { status: 'healthy', timestamp: new Date().toISOString(), redisConnected: !!redis };
});
// Endpoint para processamento e cache de DRE
app.post('/api/v1/jobs/dre-cache', async (req, reply) => {
    const { tenantId, year, month, data } = req.body;
    if (!tenantId || !year) {
        return reply.status(400).send({ error: 'tenantId e year são obrigatórios' });
    }
    if (redis) {
        const key = `dre:${tenantId}:${year}:${month || 'all'}`;
        await redis.set(key, JSON.stringify(data), { ex: 3600 }); // 1 hora de TTL
        return { success: true, key, cached: true };
    }
    return { success: true, cached: false, message: 'Redis não configurado localmente' };
});
const PORT = Number(process.env.PORT) || 4000;
const start = async () => {
    try {
        await app.listen({ port: PORT, host: '0.0.0.0' });
        app.log.info(`Worker service executando na porta ${PORT}`);
    }
    catch (err) {
        app.log.error(err);
        process.exit(1);
    }
};
start();
