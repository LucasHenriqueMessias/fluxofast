import Fastify from 'fastify';
import dotenv from 'dotenv';
import { Redis } from '@upstash/redis';

dotenv.config();

const app = Fastify({ logger: true });

const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN
    })
  : null;

app.get('/health', async () => {
  return { status: 'healthy', timestamp: new Date().toISOString(), redisConnected: !!redis };
});

// Endpoint para processamento e cache de DRE
app.post<{ Body: { tenantId: string; year: number; month?: number; data: any } }>('/api/v1/jobs/dre-cache', async (req, reply) => {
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
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
