import { getDb, createSupervisor } from './server/db.ts';
import crypto from 'crypto';

async function main() {
  const db = await getDb();
  if (!db) {
    console.error('Database not available');
    process.exit(1);
  }

  const accessToken = crypto.randomBytes(32).toString('hex');
  
  try {
    await createSupervisor({
      name: 'Supervisor Natulab',
      email: 'supervisor@natulab.com',
      accessToken: accessToken,
      isActive: true,
    });
    
    console.log('Supervisor criado com sucesso!');
    console.log('Access Token:', accessToken);
    console.log('Link de edição:', `https://seu-dominio.com/supervisor?token=${accessToken}`);
  } catch (error) {
    console.error('Erro ao criar supervisor:', error);
    process.exit(1);
  }
}

main();
