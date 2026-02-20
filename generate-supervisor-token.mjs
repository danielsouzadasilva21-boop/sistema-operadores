#!/usr/bin/env node

import crypto from 'crypto';
import mysql from 'mysql2/promise';

const accessToken = crypto.randomBytes(32).toString('hex');

async function createSupervisor() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'curso_natulab',
    });

    const query = `
      INSERT INTO supervisors (name, email, accessToken, isActive, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, NOW(), NOW())
    `;

    await connection.execute(query, [
      'Supervisor Natulab',
      'supervisor@natulab.com',
      accessToken,
      true,
    ]);

    console.log('\n✓ Supervisor criado com sucesso!\n');
    console.log('Access Token:', accessToken);
    console.log('\nLink de edição do supervisor:');
    console.log(`https://seu-dominio.com/supervisor?token=${accessToken}\n`);

    await connection.end();
  } catch (error) {
    console.error('Erro ao criar supervisor:', error);
    process.exit(1);
  }
}

createSupervisor();
