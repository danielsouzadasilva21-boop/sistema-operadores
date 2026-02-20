import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  course: router({
    getModules: publicProcedure.query(async () => {
      const { getCourseModules } = await import("./db");
      return getCourseModules();
    }),
    getQuestions: publicProcedure.query(async () => {
      const { getAssessmentQuestions } = await import("./db");
      return getAssessmentQuestions();
    }),
    createParticipant: publicProcedure
      .input((val: unknown) => {
        if (typeof val === "object" && val !== null && "name" in val && "sessionId" in val) {
          return val as { name: string; email?: string; sessionId: string };
        }
        throw new Error("Invalid input");
      })
      .mutation(async ({ input }) => {
        const { createParticipant, getParticipantBySessionId } = await import("./db");
        const existing = await getParticipantBySessionId(input.sessionId);
        if (existing) return existing;
        const result = await createParticipant({
          sessionId: input.sessionId,
          name: input.name,
          email: input.email,
        });
        return result;
      }),
    getParticipant: publicProcedure
      .input((val: unknown) => {
        if (typeof val === "string") return val;
        throw new Error("Invalid input");
      })
      .query(async ({ input }) => {
        const { getParticipantBySessionId } = await import("./db");
        return getParticipantBySessionId(input);
      }),
    submitAssessment: publicProcedure
      .input((val: unknown) => {
        if (typeof val === "object" && val !== null && "sessionId" in val && "answers" in val) {
          return val as { sessionId: string; answers: Array<{ questionId: number; selectedAnswer: string }> };
        }
        throw new Error("Invalid input");
      })
      .mutation(async ({ input }) => {
        const { getParticipantBySessionId, getAssessmentQuestions, saveParticipantAnswers, updateParticipant } = await import("./db");
        const participant = await getParticipantBySessionId(input.sessionId);
        if (!participant) throw new Error("Participant not found");
        
        const questions = await getAssessmentQuestions();
        const answersWithCorrectness = input.answers.map(answer => {
          const question = questions.find(q => q.id === answer.questionId);
          return {
            questionId: answer.questionId,
            selectedAnswer: answer.selectedAnswer,
            isCorrect: question?.correctAnswer === answer.selectedAnswer,
          };
        });
        
        await saveParticipantAnswers(participant.id, answersWithCorrectness);
        
        const correctCount = answersWithCorrectness.filter(a => a.isCorrect).length;
        const score = Math.round((correctCount / input.answers.length) * 100);
        const passed = score >= 70;
        
        await updateParticipant(input.sessionId, {
          assessmentScore: score,
          assessmentPassed: passed,
        });
        
        return { score, passed, correctCount, totalQuestions: input.answers.length };
      }),
  }),
  admin: router({
    getAllParticipants: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
      const { getAllParticipants } = await import("./db");
      return getAllParticipants();
    }),
  }),
  supervisor: router({
    verifySupervisor: publicProcedure
      .input((val: unknown) => {
        if (typeof val === "string") return val;
        throw new Error("Invalid input");
      })
      .query(async ({ input }) => {
        const { getSupervisorByAccessToken } = await import("./db");
        const supervisor = await getSupervisorByAccessToken(input);
        if (!supervisor) throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid supervisor token" });
        return { id: supervisor.id, name: supervisor.name, email: supervisor.email };
      }),
    updateModule: publicProcedure
      .input((val: unknown) => {
        if (typeof val === "object" && val !== null && "supervisorToken" in val && "moduleId" in val && "data" in val) {
          return val as { supervisorToken: string; moduleId: number; data: { title?: string; description?: string; content?: string } };
        }
        throw new Error("Invalid input");
      })
      .mutation(async ({ input }) => {
        const { getSupervisorByAccessToken, updateCourseModule } = await import("./db");
        const supervisor = await getSupervisorByAccessToken(input.supervisorToken);
        if (!supervisor) throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid supervisor token" });
        
        await updateCourseModule(input.moduleId, input.data);
        return { success: true };
      }),
    updateQuestion: publicProcedure
      .input((val: unknown) => {
        if (typeof val === "object" && val !== null && "supervisorToken" in val && "questionId" in val && "data" in val) {
          return val as { supervisorToken: string; questionId: number; data: { question?: string; alternativeA?: string; alternativeB?: string; alternativeC?: string; alternativeD?: string; correctAnswer?: string } };
        }
        throw new Error("Invalid input");
      })
      .mutation(async ({ input }) => {
        const { getSupervisorByAccessToken, updateAssessmentQuestion } = await import("./db");
        const supervisor = await getSupervisorByAccessToken(input.supervisorToken);
        if (!supervisor) throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid supervisor token" });
        
        await updateAssessmentQuestion(input.questionId, input.data);
        return { success: true };
      }),
  }),
  performance: router({
    getMetrics: publicProcedure
      .input((val: unknown) => {
        if (typeof val === "string") return val;
        throw new Error("Invalid input");
      })
      .query(async ({ input }) => {
        const { getSupervisorByAccessToken, getPerformanceWithParticipantInfo } = await import("./db");
        const supervisor = await getSupervisorByAccessToken(input);
        if (!supervisor) throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid supervisor token" });
        
        return getPerformanceWithParticipantInfo();
      }),
    getParticipantMetrics: publicProcedure
      .input((val: unknown) => {
        if (typeof val === "string") return val;
        throw new Error("Invalid input");
      })
      .query(async ({ input }) => {
        const { getPerformanceMetrics } = await import("./db");
        return getPerformanceMetrics(parseInt(input));
      }),
  }),
});

export type AppRouter = typeof appRouter;
