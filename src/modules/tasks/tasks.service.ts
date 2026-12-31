import { and, asc, desc, eq, ilike, inArray, or, sql, SQL } from 'drizzle-orm';
import {
  cohorts,
  db,
  enrollments,
  getTxDb,
  taskAssignees,
  taskAttachments,
  taskComments,
  taskSubmissions,
  tasks,
  users,
} from '../../db';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';
import { deleteFile, uploadFile } from '../../services/storage';
import { AuthUser } from '../../types/auth';
import {
  CreateTaskCommentInput,
  CreateTaskInput,
  ListTasksQuery,
  MoveTaskInput,
  ReviewTaskInput,
  UpdateMySubmissionInput,
  UpdateSubmissionInput,
  UpdateTaskInput,
} from './tasks.schemas';
import {
  SerializedSubmissionSummary,
  SerializedTaskAssignee,
  SerializedTaskAttachment,
  SerializedTaskComment,
  SerializedTaskItem,
  SerializedTaskSubmission,
  serializeTaskAssignee,
  serializeTaskAttachmentWithUrl,
  serializeTaskComment,
  serializeTaskItem,
  serializeTaskSubmission,
} from './tasks.serializers';

type TaskRow = typeof tasks.$inferSelect;
type CohortRow = typeof cohorts.$inferSelect;

async function fetchTaskWithCohort(taskId: string): Promise<{
  task: TaskRow;
  cohort: CohortRow;
} | undefined> {
  const [row] = await db
    .select({
      task: tasks,
      cohort: cohorts,
    })
    .from(tasks)
    .innerJoin(cohorts, eq(tasks.cohortId, cohorts.id))
    .where(eq(tasks.id, taskId))
    .limit(1);

  return row;
}

async function getStudentCohortIds(studentId: string): Promise<string[]> {
  const rows = await db
    .select({ cohortId: enrollments.cohortId })
    .from(enrollments)
    .where(eq(enrollments.studentId, studentId));

  return Array.from(new Set(rows.map((r) => r.cohortId)));
}

function assertMentorCohortAccess(actor: AuthUser, cohortMentorId: string): void {
  if (actor.role === 'mentor' && cohortMentorId !== actor.id) {
    throw new AppError(
      403,
      'Access denied. You can only manage tasks for your assigned cohorts',
      'FORBIDDEN'
    );
  }
}

async function assertCohortScopeAccess(
  actor: AuthUser,
  cohort: CohortRow
): Promise<void> {
  if (actor.role === 'admin') return;

  if (actor.role === 'mentor') {
    assertMentorCohortAccess(actor, cohort.mentorId);
    return;
  }

  const [enrollment] = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(
      and(
        eq(enrollments.studentId, actor.id),
        eq(enrollments.cohortId, cohort.id)
      )
    )
    .limit(1);

  if (!enrollment) {
    throw new AppError(
      403,
      'Access denied. You can only access tasks within your cohort',
      'FORBIDDEN'
    );
  }
}

async function assertStudentAssignedToTask(
  studentId: string,
  taskId: string
): Promise<void> {
  const [assignment] = await db
    .select({ taskId: taskAssignees.taskId })
    .from(taskAssignees)
    .where(
      and(
        eq(taskAssignees.taskId, taskId),
        eq(taskAssignees.studentId, studentId)
      )
    )
    .limit(1);

  if (!assignment) {
    throw new AppError(
      403,
      'Access denied. Students can only update tasks assigned to them',
      'FORBIDDEN'
    );
  }
}

async function validateAssigneesInCohort(
  cohortId: string,
  assigneeIds: string[]
): Promise<void> {
  if (assigneeIds.length === 0) return;

  const enrolledRows = await db
    .select({ studentId: enrollments.studentId })
    .from(enrollments)
    .where(
      and(
        eq(enrollments.cohortId, cohortId),
        inArray(enrollments.studentId, assigneeIds)
      )
    );

  const enrolledSet = new Set(enrolledRows.map((r) => r.studentId));
  const invalidIds = assigneeIds.filter((id) => !enrolledSet.has(id));

  if (invalidIds.length > 0) {
    throw new AppError(
      400,
      'One or more assignees are not enrolled in this task cohort',
      'STUDENT_NOT_IN_COHORT',
      { invalidStudentIds: invalidIds }
    );
  }
}

function extractStorageKey(storedRef: string): string | null {
  if (!storedRef) return null;
  if (storedRef.startsWith('/uploads/')) {
    return storedRef.slice('/uploads/'.length);
  }
  if (env.S3_PUBLIC_BASE_URL) {
    const prefix = `${env.S3_PUBLIC_BASE_URL.replace(/\/$/, '')}/`;
    if (storedRef.startsWith(prefix)) {
      return storedRef.slice(prefix.length);
    }
  }
  if (storedRef.startsWith('http://') || storedRef.startsWith('https://')) {
    return null;
  }
  return storedRef;
}

async function assertStudentTaskAttachmentAccess(
  actor: AuthUser,
  taskId: string,
  cohort: CohortRow
): Promise<void> {
  if (actor.role === 'admin') return;

  if (actor.role === 'mentor') {
    assertMentorCohortAccess(actor, cohort.mentorId);
    return;
  }

  const [assignment, enrollment] = await Promise.all([
    db
      .select({ taskId: taskAssignees.taskId })
      .from(taskAssignees)
      .where(
        and(
          eq(taskAssignees.taskId, taskId),
          eq(taskAssignees.studentId, actor.id)
        )
      )
      .limit(1),
    db
      .select({ id: enrollments.id })
      .from(enrollments)
      .where(
        and(
          eq(enrollments.studentId, actor.id),
          eq(enrollments.cohortId, cohort.id)
        )
      )
      .limit(1),
  ]);

  if (assignment.length === 0 && enrollment.length === 0) {
    throw new AppError(
      403,
      'Access denied. You can only upload attachments to tasks assigned to you or within your cohort',
      'FORBIDDEN'
    );
  }
}

async function hydrateTasks(
  taskRows: TaskRow[],
  actor: AuthUser
): Promise<SerializedTaskItem[]> {
  if (taskRows.length === 0) return [];

  const taskIds = taskRows.map((t) => t.id);

  const [assigneeRows, commentRows, attachmentRows, submissionRows] = await Promise.all([
    db
      .select({
        taskId: taskAssignees.taskId,
        id: users.id,
        name: users.name,
        nameAr: users.nameAr,
        avatarInitials: users.avatarInitials,
      })
      .from(taskAssignees)
      .innerJoin(users, eq(taskAssignees.studentId, users.id))
      .where(inArray(taskAssignees.taskId, taskIds))
      .orderBy(asc(users.name)),
    db
      .select({
        comment: taskComments,
        author: {
          id: users.id,
          name: users.name,
          nameAr: users.nameAr,
          role: users.role,
        },
      })
      .from(taskComments)
      .innerJoin(users, eq(taskComments.authorId, users.id))
      .where(inArray(taskComments.taskId, taskIds))
      .orderBy(asc(taskComments.createdAt)),
    db
      .select()
      .from(taskAttachments)
      .where(inArray(taskAttachments.taskId, taskIds))
      .orderBy(asc(taskAttachments.createdAt)),
    db
      .select({
        submission: taskSubmissions,
        student: {
          id: users.id,
          name: users.name,
          nameAr: users.nameAr,
          avatarInitials: users.avatarInitials,
        },
      })
      .from(taskSubmissions)
      .innerJoin(users, eq(taskSubmissions.studentId, users.id))
      .where(inArray(taskSubmissions.taskId, taskIds))
      .orderBy(asc(users.name)),
  ]);

  const serializedAttachments = await Promise.all(
    attachmentRows.map((row) => serializeTaskAttachmentWithUrl(row))
  );

  const assigneesByTaskId = new Map<string, SerializedTaskAssignee[]>();
  for (const row of assigneeRows) {
    const list = assigneesByTaskId.get(row.taskId) ?? [];
    list.push(serializeTaskAssignee(row));
    assigneesByTaskId.set(row.taskId, list);
  }

  const commentsByTaskId = new Map<string, SerializedTaskComment[]>();
  for (const row of commentRows) {
    const list = commentsByTaskId.get(row.comment.taskId) ?? [];
    list.push(serializeTaskComment({ comment: row.comment, author: row.author }));
    commentsByTaskId.set(row.comment.taskId, list);
  }

  const attachmentsByTaskId = new Map<string, SerializedTaskAttachment[]>();
  const attachmentsByTaskAndStudent = new Map<string, SerializedTaskAttachment[]>();
  for (const attachment of serializedAttachments) {
    const list = attachmentsByTaskId.get(attachment.taskId) ?? [];
    list.push(attachment);
    attachmentsByTaskId.set(attachment.taskId, list);

    if (attachment.studentId) {
      const key = `${attachment.taskId}:${attachment.studentId}`;
      const studentList = attachmentsByTaskAndStudent.get(key) ?? [];
      studentList.push(attachment);
      attachmentsByTaskAndStudent.set(key, studentList);
    }
  }

  const submissionsByTaskId = new Map<string, SerializedTaskSubmission[]>();
  for (const row of submissionRows) {
    const key = `${row.submission.taskId}:${row.submission.studentId}`;
    const serialized = serializeTaskSubmission({
      submission: row.submission,
      student: row.student,
      attachments: attachmentsByTaskAndStudent.get(key) ?? [],
    });
    const list = submissionsByTaskId.get(row.submission.taskId) ?? [];
    list.push(serialized);
    submissionsByTaskId.set(row.submission.taskId, list);
  }

  return taskRows.map((task) => {
    const allAttachments = attachmentsByTaskId.get(task.id) ?? [];
    const allSubmissions = submissionsByTaskId.get(task.id) ?? [];

    const submissionSummary: SerializedSubmissionSummary = {
      total: allSubmissions.length,
      submitted: allSubmissions.filter(
        (s) =>
          s.submittedAt !== null ||
          s.submissionUrl !== null ||
          s.status === 'in_review' ||
          s.status === 'done'
      ).length,
      inReview: allSubmissions.filter((s) => s.status === 'in_review').length,
      done: allSubmissions.filter((s) => s.status === 'done').length,
    };

    const isStudent = actor.role === 'student';
    const visibleAttachments = isStudent
      ? allAttachments.filter((att) => att.studentId === null || att.studentId === actor.id)
      : allAttachments;
    const mySubmission = isStudent
      ? allSubmissions.find((s) => s.studentId === actor.id) ?? null
      : null;
    const visibleSubmissions = isStudent
      ? mySubmission
        ? [mySubmission]
        : []
      : allSubmissions;

    return serializeTaskItem({
      task,
      assignees: assigneesByTaskId.get(task.id) ?? [],
      comments: commentsByTaskId.get(task.id) ?? [],
      attachments: visibleAttachments,
      submissionSummary,
      mySubmission,
      submissions: visibleSubmissions,
    });
  });
}

async function hydrateSingleTask(
  taskRow: TaskRow,
  actor: AuthUser
): Promise<SerializedTaskItem> {
  const [hydrated] = await hydrateTasks([taskRow], actor);
  if (!hydrated) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }
  return hydrated;
}

export async function listTasks(
  actor: AuthUser,
  query: ListTasksQuery
): Promise<{ tasks: SerializedTaskItem[] }> {
  const conditions: SQL[] = [];

  if (actor.role === 'mentor') {
    conditions.push(eq(cohorts.mentorId, actor.id));
  } else if (actor.role === 'student') {
    const studentCohortIds = await getStudentCohortIds(actor.id);
    if (studentCohortIds.length === 0) {
      return { tasks: [] };
    }
    conditions.push(inArray(tasks.cohortId, studentCohortIds));
  }

  if (query.cohortId) {
    conditions.push(eq(tasks.cohortId, query.cohortId));
  }

  if (query.status) {
    conditions.push(eq(tasks.status, query.status));
  }

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCond = or(
      ilike(tasks.title, pattern),
      ilike(tasks.code, pattern),
      sql`EXISTS (SELECT 1 FROM unnest(${tasks.labels}) AS lbl WHERE lbl ILIKE ${pattern})`
    );
    if (searchCond) conditions.push(searchCond);
  }

  if (query.myTasksOnly) {
    conditions.push(
      sql`EXISTS (SELECT 1 FROM ${taskAssignees} WHERE ${taskAssignees.taskId} = ${tasks.id} AND ${taskAssignees.studentId} = ${actor.id})`
    );
  }

  const rows = await db
    .select({ task: tasks })
    .from(tasks)
    .innerJoin(cohorts, eq(tasks.cohortId, cohorts.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(tasks.createdAt));

  const hydrated = await hydrateTasks(rows.map((r) => r.task), actor);
  return { tasks: hydrated };
}

export async function getTaskDetail(
  actor: AuthUser,
  taskId: string
): Promise<{ task: SerializedTaskItem }> {
  const row = await fetchTaskWithCohort(taskId);
  if (!row) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  await assertCohortScopeAccess(actor, row.cohort);

  const task = await hydrateSingleTask(row.task, actor);
  return { task };
}

export async function createTask(
  actor: AuthUser,
  input: CreateTaskInput
): Promise<{ task: SerializedTaskItem }> {
  const [cohort] = await db
    .select()
    .from(cohorts)
    .where(eq(cohorts.id, input.cohortId))
    .limit(1);

  if (!cohort) {
    throw new AppError(404, 'Cohort not found', 'COHORT_NOT_FOUND');
  }

  assertMentorCohortAccess(actor, cohort.mentorId);
  await validateAssigneesInCohort(cohort.id, input.assigneeIds);

  const created = await getTxDb().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('codiz_task_code_seq'))`);

    const maxResult = await tx.execute(
      sql`SELECT COALESCE(MAX((SUBSTRING(code FROM '^CDZ-([0-9]+)$'))::int), 100) AS max_num FROM tasks`
    );
    const rawMax = (maxResult.rows[0] as { max_num?: number | string } | undefined)?.max_num;
    const nextNumber = Math.max(Number(rawMax ?? 100), 100) + 1;
    const code = `CDZ-${nextNumber}`;

    const [inserted] = await tx
      .insert(tasks)
      .values({
        code,
        cohortId: cohort.id,
        title: input.title,
        description: input.description ?? '',
        status: input.status ?? 'todo',
        priority: input.priority ?? 'medium',
        labels: input.labels ?? [],
        createdBy: actor.id,
        dueDate: input.dueDate,
        submissionUrl: null,
        needsChanges: false,
      })
      .returning();

    if (!inserted) {
      throw new AppError(500, 'Failed to create task', 'INTERNAL_SERVER_ERROR');
    }

    if (input.assigneeIds.length > 0) {
      await tx.insert(taskAssignees).values(
        input.assigneeIds.map((studentId) => ({
          taskId: inserted.id,
          studentId,
        }))
      );

      await tx
        .insert(taskSubmissions)
        .values(
          input.assigneeIds.map((studentId) => ({
            taskId: inserted.id,
            studentId,
            status: inserted.status,
          }))
        )
        .onConflictDoNothing({
          target: [taskSubmissions.taskId, taskSubmissions.studentId],
        });
    }

    return inserted;
  });

  const task = await hydrateSingleTask(created, actor);
  return { task };
}

export async function updateTask(
  actor: AuthUser,
  taskId: string,
  input: UpdateTaskInput
): Promise<{ task: SerializedTaskItem }> {
  const row = await fetchTaskWithCohort(taskId);
  if (!row) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  assertMentorCohortAccess(actor, row.cohort.mentorId);

  if (input.assigneeIds !== undefined) {
    await validateAssigneesInCohort(row.cohort.id, input.assigneeIds);
  }

  const updates: Partial<typeof tasks.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) updates.title = input.title;
  if (input.description !== undefined) updates.description = input.description;
  if (input.priority !== undefined) updates.priority = input.priority;
  if (input.dueDate !== undefined) updates.dueDate = input.dueDate;
  if (input.labels !== undefined) updates.labels = input.labels;

  const updated =
    input.assigneeIds !== undefined
      ? await getTxDb().transaction(async (tx) => {
          const [updatedTask] = await tx
            .update(tasks)
            .set(updates)
            .where(eq(tasks.id, taskId))
            .returning();

          if (!updatedTask) {
            throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
          }

          await tx.delete(taskAssignees).where(eq(taskAssignees.taskId, taskId));
          if (input.assigneeIds && input.assigneeIds.length > 0) {
            await tx.insert(taskAssignees).values(
              input.assigneeIds.map((studentId) => ({
                taskId,
                studentId,
              }))
            );

            await tx
              .insert(taskSubmissions)
              .values(
                input.assigneeIds.map((studentId) => ({
                  taskId,
                  studentId,
                  status: updatedTask.status,
                }))
              )
              .onConflictDoNothing({
                target: [taskSubmissions.taskId, taskSubmissions.studentId],
              });
          }

          return updatedTask;
        })
      : (
          await db
            .update(tasks)
            .set(updates)
            .where(eq(tasks.id, taskId))
            .returning()
        )[0];

  if (!updated) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  const task = await hydrateSingleTask(updated, actor);
  return { task };
}

export async function moveTask(
  actor: AuthUser,
  taskId: string,
  input: MoveTaskInput
): Promise<{ task: SerializedTaskItem }> {
  const row = await fetchTaskWithCohort(taskId);
  if (!row) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  await assertCohortScopeAccess(actor, row.cohort);

  if (actor.role === 'student') {
    await assertStudentAssignedToTask(actor.id, taskId);

    if (input.status === 'done') {
      throw new AppError(
        403,
        'Only a mentor or admin can approve and move a task to Done',
        'FORBIDDEN'
      );
    }
  }

  const updates: Partial<typeof tasks.$inferInsert> = {
    status: input.status,
    updatedAt: new Date(),
  };

  if (input.status === 'done') {
    updates.needsChanges = false;
  }

  const [updated] = await db
    .update(tasks)
    .set(updates)
    .where(eq(tasks.id, taskId))
    .returning();

  if (!updated) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  const task = await hydrateSingleTask(updated, actor);
  return { task };
}

export async function updateTaskSubmission(
  actor: AuthUser,
  taskId: string,
  input: UpdateSubmissionInput
): Promise<{ task: SerializedTaskItem }> {
  const row = await fetchTaskWithCohort(taskId);
  if (!row) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  await assertCohortScopeAccess(actor, row.cohort);

  if (actor.role === 'student') {
    await assertStudentAssignedToTask(actor.id, taskId);
  }

  const updated = input.submitForReview
    ? await getTxDb().transaction(async (tx) => {
        const [updatedTask] = await tx
          .update(tasks)
          .set({
            submissionUrl: input.submissionUrl,
            status: 'in_review',
            needsChanges: false,
            updatedAt: new Date(),
          })
          .where(eq(tasks.id, taskId))
          .returning();

        if (!updatedTask) {
          throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
        }

        const activityBody = input.submissionUrl
          ? `Submitted work for review: ${input.submissionUrl}`
          : 'Submitted work for review';

        await tx.insert(taskComments).values({
          taskId,
          authorId: actor.id,
          body: activityBody,
          isReviewDecision: null,
        });

        return updatedTask;
      })
    : (
        await db
          .update(tasks)
          .set({
            submissionUrl: input.submissionUrl,
            updatedAt: new Date(),
          })
          .where(eq(tasks.id, taskId))
          .returning()
      )[0];

  if (!updated) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  const task = await hydrateSingleTask(updated, actor);
  return { task };
}

export async function reviewTask(
  actor: AuthUser,
  taskId: string,
  input: ReviewTaskInput
): Promise<{ task: SerializedTaskItem; comment: SerializedTaskComment }> {
  const row = await fetchTaskWithCohort(taskId);
  if (!row) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  assertMentorCohortAccess(actor, row.cohort.mentorId);

  const [author] = await db
    .select({
      id: users.id,
      name: users.name,
      nameAr: users.nameAr,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, actor.id))
    .limit(1);

  if (!author) {
    throw new AppError(401, 'Authenticated user not found', 'UNAUTHORIZED');
  }

  const isApproved = input.decision === 'approved';
  const nextStatus = isApproved ? 'done' : 'in_progress';
  const nextNeedsChanges = !isApproved;
  const commentBody =
    input.note && input.note.length > 0
      ? input.note
      : isApproved
        ? 'Approved task submission'
        : 'Changes requested on task submission';

  const { updatedTask, insertedComment } = await getTxDb().transaction(async (tx) => {
    const [uTask] = await tx
      .update(tasks)
      .set({
        status: nextStatus,
        needsChanges: nextNeedsChanges,
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, taskId))
      .returning();

    if (!uTask) {
      throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
    }

    const [cRow] = await tx
      .insert(taskComments)
      .values({
        taskId,
        authorId: actor.id,
        body: commentBody,
        isReviewDecision: input.decision,
      })
      .returning();

    if (!cRow) {
      throw new AppError(500, 'Failed to create review comment', 'INTERNAL_SERVER_ERROR');
    }

    return { updatedTask: uTask, insertedComment: cRow };
  });

  const task = await hydrateSingleTask(updatedTask, actor);
  const comment = serializeTaskComment({ comment: insertedComment, author });

  return { task, comment };
}

export async function updateMySubmission(
  actor: AuthUser,
  taskId: string,
  input: UpdateMySubmissionInput
): Promise<{ submission: SerializedTaskSubmission; task: SerializedTaskItem }> {
  const row = await fetchTaskWithCohort(taskId);
  if (!row) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  await assertStudentAssignedToTask(actor.id, taskId);

  if (input.status === 'done') {
    throw new AppError(
      403,
      'Only a mentor or admin can approve and move a task to Done',
      'FORBIDDEN'
    );
  }

  const now = new Date();
  await db
    .insert(taskSubmissions)
    .values({
      taskId,
      studentId: actor.id,
      status: row.task.status,
    })
    .onConflictDoNothing({
      target: [taskSubmissions.taskId, taskSubmissions.studentId],
    });

  const updates: Partial<typeof taskSubmissions.$inferInsert> = {
    updatedAt: now,
  };

  if (input.submissionUrl !== undefined) {
    updates.submissionUrl = input.submissionUrl;
  }

  if (input.status !== undefined) {
    updates.status = input.status;
  }

  if (input.submitForReview === true) {
    updates.status = 'in_review';
    updates.needsChanges = false;
    updates.submittedAt = now;
  } else if (input.status === 'in_review') {
    updates.submittedAt = now;
  }

  const [updated] = await db
    .update(taskSubmissions)
    .set(updates)
    .where(and(eq(taskSubmissions.taskId, taskId), eq(taskSubmissions.studentId, actor.id)))
    .returning();

  if (!updated) {
    throw new AppError(404, 'Submission not found', 'SUBMISSION_NOT_FOUND');
  }

  const task = await hydrateSingleTask(row.task, actor);
  const submission = task.mySubmission;
  if (!submission) {
    throw new AppError(404, 'Submission not found', 'SUBMISSION_NOT_FOUND');
  }

  return { submission, task };
}

export async function reviewStudentSubmission(
  actor: AuthUser,
  taskId: string,
  studentId: string,
  input: ReviewTaskInput
): Promise<{ submission: SerializedTaskSubmission; task: SerializedTaskItem }> {
  const row = await fetchTaskWithCohort(taskId);
  if (!row) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  assertMentorCohortAccess(actor, row.cohort.mentorId);

  const [existing] = await db
    .select({ id: taskSubmissions.id })
    .from(taskSubmissions)
    .where(and(eq(taskSubmissions.taskId, taskId), eq(taskSubmissions.studentId, studentId)))
    .limit(1);

  if (!existing) {
    const [assignment] = await db
      .select({ taskId: taskAssignees.taskId })
      .from(taskAssignees)
      .where(and(eq(taskAssignees.taskId, taskId), eq(taskAssignees.studentId, studentId)))
      .limit(1);

    if (!assignment) {
      throw new AppError(404, 'Submission not found for this student', 'SUBMISSION_NOT_FOUND');
    }

    await db
      .insert(taskSubmissions)
      .values({
        taskId,
        studentId,
        status: row.task.status,
      })
      .onConflictDoNothing({
        target: [taskSubmissions.taskId, taskSubmissions.studentId],
      });
  }

  const now = new Date();
  const isApproved = input.decision === 'approved';
  const [updated] = await db
    .update(taskSubmissions)
    .set({
      status: isApproved ? 'done' : 'in_progress',
      needsChanges: !isApproved,
      reviewedBy: actor.id,
      reviewedAt: now,
      reviewNote: input.note !== undefined ? input.note : null,
      updatedAt: now,
    })
    .where(and(eq(taskSubmissions.taskId, taskId), eq(taskSubmissions.studentId, studentId)))
    .returning();

  if (!updated) {
    throw new AppError(404, 'Submission not found for this student', 'SUBMISSION_NOT_FOUND');
  }

  const task = await hydrateSingleTask(row.task, actor);
  const submission = task.submissions.find((s) => s.studentId === studentId);
  if (!submission) {
    throw new AppError(404, 'Submission not found for this student', 'SUBMISSION_NOT_FOUND');
  }

  return { submission, task };
}

export async function addTaskComment(
  actor: AuthUser,
  taskId: string,
  input: CreateTaskCommentInput
): Promise<{ comment: SerializedTaskComment }> {
  const row = await fetchTaskWithCohort(taskId);
  if (!row) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  await assertCohortScopeAccess(actor, row.cohort);

  const [author] = await db
    .select({
      id: users.id,
      name: users.name,
      nameAr: users.nameAr,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, actor.id))
    .limit(1);

  if (!author) {
    throw new AppError(401, 'Authenticated user not found', 'UNAUTHORIZED');
  }

  const [inserted] = await db
    .insert(taskComments)
    .values({
      taskId,
      authorId: actor.id,
      body: input.body,
      isReviewDecision: null,
    })
    .returning();

  if (!inserted) {
    throw new AppError(500, 'Failed to add comment', 'INTERNAL_SERVER_ERROR');
  }

  return {
    comment: serializeTaskComment({ comment: inserted, author }),
  };
}

export async function uploadTaskAttachment(
  actor: AuthUser,
  taskId: string,
  file?: Express.Multer.File
): Promise<{ attachment: SerializedTaskAttachment }> {
  const row = await fetchTaskWithCohort(taskId);
  if (!row) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  await assertStudentTaskAttachmentAccess(actor, taskId, row.cohort);

  if (!file) {
    throw new AppError(400, 'Attachment file is required (field name: file)', 'FILE_REQUIRED');
  }

  const uploaded = await uploadFile({
    buffer: file.buffer,
    originalName: file.originalname,
    mimeType: file.mimetype,
    folder: 'task-attachments',
  });

  try {
    const [inserted] = await db
      .insert(taskAttachments)
      .values({
        taskId,
        uploadedBy: actor.id,
        studentId: actor.role === 'student' ? actor.id : null,
        fileName: uploaded.originalName,
        fileUrl: uploaded.storedRef,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.size,
      })
      .returning();

    if (!inserted) {
      throw new AppError(500, 'Failed to save task attachment', 'INTERNAL_SERVER_ERROR');
    }

    return {
      attachment: await serializeTaskAttachmentWithUrl(inserted),
    };
  } catch (error) {
    await deleteFile(uploaded.key).catch(() => {});
    throw error;
  }
}

export async function deleteTaskAttachment(
  actor: AuthUser,
  taskId: string,
  attachmentId: string
): Promise<{ message: string; id: string }> {
  const row = await fetchTaskWithCohort(taskId);
  if (!row) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  const [attachment] = await db
    .select()
    .from(taskAttachments)
    .where(and(eq(taskAttachments.id, attachmentId), eq(taskAttachments.taskId, taskId)))
    .limit(1);

  if (!attachment) {
    throw new AppError(404, 'Attachment not found', 'ATTACHMENT_NOT_FOUND');
  }

  const isUploader = attachment.uploadedBy === actor.id;
  if (actor.role === 'student' && !isUploader) {
    throw new AppError(
      403,
      'Access denied. You can only delete attachments you uploaded',
      'FORBIDDEN'
    );
  }

  if (actor.role === 'mentor' && !isUploader) {
    assertMentorCohortAccess(actor, row.cohort.mentorId);
  }

  const storageKey = extractStorageKey(attachment.fileUrl);
  if (storageKey) {
    await deleteFile(storageKey);
  }

  const [deleted] = await db
    .delete(taskAttachments)
    .where(and(eq(taskAttachments.id, attachmentId), eq(taskAttachments.taskId, taskId)))
    .returning({ id: taskAttachments.id });

  if (!deleted) {
    throw new AppError(404, 'Attachment not found', 'ATTACHMENT_NOT_FOUND');
  }

  return {
    message: 'Attachment deleted successfully',
    id: deleted.id,
  };
}

export async function deleteTask(
  actor: AuthUser,
  taskId: string
): Promise<{ message: string; id: string }> {
  const row = await fetchTaskWithCohort(taskId);
  if (!row) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  assertMentorCohortAccess(actor, row.cohort.mentorId);

  const existingAttachments = await db
    .select({ fileUrl: taskAttachments.fileUrl })
    .from(taskAttachments)
    .where(eq(taskAttachments.taskId, taskId));

  const [deleted] = await db
    .delete(tasks)
    .where(eq(tasks.id, taskId))
    .returning({ id: tasks.id });

  if (!deleted) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  await Promise.all(
    existingAttachments.map((att) => {
      const storageKey = extractStorageKey(att.fileUrl);
      return storageKey ? deleteFile(storageKey).catch(() => {}) : Promise.resolve();
    })
  );

  return {
    message: 'Task deleted successfully',
    id: deleted.id,
  };
}
