import mysql from 'mysql2/promise';
import fs from 'fs';

const connection = await mysql.createConnection(process.env.DATABASE_URL);

// Clear existing data
await connection.execute('DELETE FROM courseModules');
await connection.execute('DELETE FROM assessmentQuestions');

// Insert modules
const modules = [
  { title: 'Introdução às BPF', description: 'Fundamentos das Boas Práticas de Fabricação', order: 1 },
  { title: 'Higiene e Conduta Profissional', description: 'Padrões de higiene e comportamento profissional', order: 2 },
  { title: 'Operações Farmacêuticas', description: 'Operações fundamentais de produção', order: 3 },
  { title: 'Documentação e Registros', description: 'Importância da documentação completa', order: 4 },
  { title: 'Segurança e Qualidade', description: 'Prevenção de contaminação e qualidade', order: 5 },
];

const courseContent = fs.readFileSync('/home/ubuntu/curso-natulab/course_content.md', 'utf-8');
const sections = courseContent.split('## Módulo ');

for (let i = 0; i < modules.length; i++) {
  const module = modules[i];
  const sectionContent = sections[i + 1] || '';
  await connection.execute(
    'INSERT INTO courseModules (title, description, content, `order`) VALUES (?, ?, ?, ?)',
    [module.title, module.description, sectionContent.substring(0, 65535), module.order]
  );
}

// Insert questions
const questionsData = JSON.parse(fs.readFileSync('/home/ubuntu/curso-natulab/assessment_questions.json', 'utf-8'));

for (const q of questionsData.questions) {
  await connection.execute(
    'INSERT INTO assessmentQuestions (module, question, alternativeA, alternativeB, alternativeC, alternativeD, correctAnswer) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [q.module, q.question, q.alternatives.A, q.alternatives.B, q.alternatives.C, q.alternatives.D, q.correctAnswer]
  );
}

console.log('✓ Dados iniciais inseridos com sucesso');
await connection.end();
