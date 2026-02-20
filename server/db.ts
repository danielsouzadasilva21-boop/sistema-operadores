import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, courseModules, assessmentQuestions, participants, participantAnswers, InsertParticipant, supervisors, InsertSupervisor, Supervisor, performanceMetrics } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Course-related queries
export async function getCourseModules() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(courseModules).orderBy(courseModules.order);
}

export async function getAssessmentQuestions() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(assessmentQuestions);
}

export async function createParticipant(data: InsertParticipant) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(participants).values(data);
  return result;
}

export async function getParticipantBySessionId(sessionId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(participants).where(eq(participants.sessionId, sessionId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateParticipant(sessionId: string, data: Partial<InsertParticipant>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(participants).set(data).where(eq(participants.sessionId, sessionId));
}

export async function saveParticipantAnswers(participantId: number, answers: Array<{ questionId: number; selectedAnswer: string; isCorrect: boolean }>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  for (const answer of answers) {
    await db.insert(participantAnswers).values({
      participantId,
      questionId: answer.questionId,
      selectedAnswer: answer.selectedAnswer,
      isCorrect: answer.isCorrect,
    });
  }
}

export async function getParticipantAnswers(participantId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(participantAnswers).where(eq(participantAnswers.participantId, participantId));
}

export async function getAllParticipants() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(participants).orderBy(participants.createdAt);
}

// Supervisor-related queries
export async function createSupervisor(data: InsertSupervisor) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(supervisors).values(data);
  return result;
}

export async function getSupervisorByAccessToken(accessToken: string): Promise<Supervisor | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(supervisors).where(eq(supervisors.accessToken, accessToken)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getSupervisorById(id: number): Promise<Supervisor | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(supervisors).where(eq(supervisors.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateCourseModule(moduleId: number, data: Partial<{ title: string; description: string; content: string }>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(courseModules).set(data).where(eq(courseModules.id, moduleId));
}

export async function getCourseModuleById(moduleId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(courseModules).where(eq(courseModules.id, moduleId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateAssessmentQuestion(questionId: number, data: Partial<{ question: string; alternativeA: string; alternativeB: string; alternativeC: string; alternativeD: string; correctAnswer: string }>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(assessmentQuestions).set(data).where(eq(assessmentQuestions.id, questionId));
}

export async function getAssessmentQuestionById(questionId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(assessmentQuestions).where(eq(assessmentQuestions.id, questionId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}


// Performance metrics queries
export async function updatePerformanceMetrics(participantId: number, score: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const existing = await db.select().from(performanceMetrics).where(eq(performanceMetrics.participantId, participantId)).limit(1);
  
  if (existing.length > 0) {
    const current = existing[0];
    const newCount = (current.assessmentCount || 0) + 1;
    const newAverage = current.averageScore ? Math.round(((current.averageScore * (newCount - 1)) + score) / newCount) : score;
    
    return db.update(performanceMetrics)
      .set({
        assessmentCount: newCount,
        averageScore: newAverage,
        lastAssessmentDate: new Date(),
      })
      .where(eq(performanceMetrics.participantId, participantId));
  } else {
    return db.insert(performanceMetrics).values({
      participantId,
      assessmentCount: 1,
      averageScore: score,
      lastAssessmentDate: new Date(),
    });
  }
}

export async function getPerformanceMetrics(participantId?: number) {
  const db = await getDb();
  if (!db) return [];
  
  if (participantId) {
    return db.select().from(performanceMetrics).where(eq(performanceMetrics.participantId, participantId));
  }
  return db.select().from(performanceMetrics).orderBy(performanceMetrics.updatedAt);
}

export async function getPerformanceWithParticipantInfo() {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.select({
    id: performanceMetrics.id,
    participantId: performanceMetrics.participantId,
    name: participants.name,
    email: participants.email,
    assessmentCount: performanceMetrics.assessmentCount,
    averageScore: performanceMetrics.averageScore,
    lastAssessmentDate: performanceMetrics.lastAssessmentDate,
    certificatesEarned: performanceMetrics.certificatesEarned,
    createdAt: performanceMetrics.createdAt,
  })
  .from(performanceMetrics)
  .leftJoin(participants, eq(performanceMetrics.participantId, participants.id))
  .orderBy(performanceMetrics.updatedAt);
  
  return result;
}

export async function updateCertificateCount(participantId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const existing = await db.select().from(performanceMetrics).where(eq(performanceMetrics.participantId, participantId)).limit(1);
  
  if (existing.length > 0) {
    return db.update(performanceMetrics)
      .set({ certificatesEarned: (existing[0].certificatesEarned || 0) + 1 })
      .where(eq(performanceMetrics.participantId, participantId));
  }
}
