#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/047370eb9f1682899ea47802e6d3a736efce2aa681d1dfeee5e00a6637e1903c/contract';
import startContract from '../../snapshots/047370eb9f1682899ea47802e6d3a736efce2aa681d1dfeee5e00a6637e1903c/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/6c1e78721800b9ffb1ace31e55c76d8917049a4e77d604dab91b3ec80f11b3ce/contract';
import endContract from '../../snapshots/6c1e78721800b9ffb1ace31e55c76d8917049a4e77d604dab91b3ec80f11b3ce/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'CBTAccessGrant',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('examId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('expiresAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('grantedById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('reason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('revokedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('startsAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'CBTAttempt',
        columns: [
          col('correctCount', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('earnedPoints', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('examId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mode', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('percentage', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('questionCount', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('startedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('IN_PROGRESS'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('submittedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('totalPoints', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'CBTAttemptQuestion',
        columns: [
          col('attemptId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('correctOptionKey', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('explanationSnapshot', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('isCorrect', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
          col('optionsSnapshot', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('points', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('questionTextSnapshot', 'text', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('selectedOptionKey', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sourceQuestionId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'CBTExam',
        columns: [
          col('academicLevelId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('accessLevel', 'text', {
            notNull: true,
            default: lit('FREE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('allowRetakes', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('courseId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('durationMinutes', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mode', 'text', {
            notNull: true,
            default: lit('BOTH'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('publishedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('randomizeOptions', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('randomizeQuestions', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('semester', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('showExplanations', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('slug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'CBTExamQuestion',
        columns: [
          col('examId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('points', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('questionId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'CBTOption',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('isCorrect', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('optionKey', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('optionText', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('questionId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('sortOrder', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'CBTQuestion',
        columns: [
          col('academicLevelId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('courseId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('difficulty', 'text', {
            notNull: true,
            default: lit('MEDIUM'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('explanation', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('imageUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('questionText', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('semester', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('topicId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'CBTTopic',
        columns: [
          col('courseId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('slug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sortOrder', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CBTAttemptQuestion',
        constraint: 'CBTAttemptQuestion_attemptId_position_key',
        columns: ['attemptId', 'position'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CBTExam',
        constraint: 'CBTExam_courseId_slug_key',
        columns: ['courseId', 'slug'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CBTExamQuestion',
        constraint: 'CBTExamQuestion_examId_questionId_key',
        columns: ['examId', 'questionId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CBTExamQuestion',
        constraint: 'CBTExamQuestion_examId_position_key',
        columns: ['examId', 'position'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CBTOption',
        constraint: 'CBTOption_questionId_optionKey_key',
        columns: ['questionId', 'optionKey'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CBTTopic',
        constraint: 'CBTTopic_courseId_slug_key',
        columns: ['courseId', 'slug'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTAccessGrant',
        index: 'CBTAccessGrant_examId_idx_a57bdadd',
        columns: ['examId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTAccessGrant',
        index: 'CBTAccessGrant_examId_status_idx_c901306a',
        columns: ['examId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTAccessGrant',
        index: 'CBTAccessGrant_grantedById_idx_416f9b2b',
        columns: ['grantedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTAccessGrant',
        index: 'CBTAccessGrant_userId_examId_status_idx_978619f1',
        columns: ['userId', 'examId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTAccessGrant',
        index: 'CBTAccessGrant_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTAttempt',
        index: 'CBTAttempt_examId_idx_a57bdadd',
        columns: ['examId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTAttempt',
        index: 'CBTAttempt_examId_status_idx_c901306a',
        columns: ['examId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTAttempt',
        index: 'CBTAttempt_userId_createdAt_idx_f726f04a',
        columns: ['userId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTAttempt',
        index: 'CBTAttempt_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTAttemptQuestion',
        index: 'CBTAttemptQuestion_attemptId_idx_94f50eb9',
        columns: ['attemptId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTAttemptQuestion',
        index: 'CBTAttemptQuestion_sourceQuestionId_idx_cdb26c3f',
        columns: ['sourceQuestionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTExam',
        index: 'CBTExam_academicLevelId_idx_38e73be7',
        columns: ['academicLevelId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTExam',
        index: 'CBTExam_courseId_academicLevelId_semester_idx_043a1ac5',
        columns: ['courseId', 'academicLevelId', 'semester'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTExam',
        index: 'CBTExam_courseId_idx_12f72d2a',
        columns: ['courseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTExam',
        index: 'CBTExam_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTExam',
        index: 'CBTExam_status_accessLevel_publishedAt_idx_529b0445',
        columns: ['status', 'accessLevel', 'publishedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTExamQuestion',
        index: 'CBTExamQuestion_examId_idx_a57bdadd',
        columns: ['examId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTExamQuestion',
        index: 'CBTExamQuestion_questionId_idx_fdb42076',
        columns: ['questionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTOption',
        index: 'CBTOption_questionId_idx_fdb42076',
        columns: ['questionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTOption',
        index: 'CBTOption_questionId_sortOrder_idx_b3771162',
        columns: ['questionId', 'sortOrder'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTQuestion',
        index: 'CBTQuestion_academicLevelId_idx_38e73be7',
        columns: ['academicLevelId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTQuestion',
        index: 'CBTQuestion_courseId_idx_12f72d2a',
        columns: ['courseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTQuestion',
        index: 'CBTQuestion_courseId_status_difficulty_idx_d9623250',
        columns: ['courseId', 'status', 'difficulty'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTQuestion',
        index: 'CBTQuestion_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTQuestion',
        index: 'CBTQuestion_topicId_idx_6f05808f',
        columns: ['topicId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTTopic',
        index: 'CBTTopic_courseId_idx_12f72d2a',
        columns: ['courseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CBTTopic',
        index: 'CBTTopic_courseId_status_sortOrder_idx_735b74d0',
        columns: ['courseId', 'status', 'sortOrder'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTAccessGrant',
        foreignKey: {
          name: 'CBTAccessGrant_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTAccessGrant',
        foreignKey: {
          name: 'CBTAccessGrant_examId_fkey',
          columns: ['examId'],
          references: { schema: 'public', table: 'CBTExam', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTAccessGrant',
        foreignKey: {
          name: 'CBTAccessGrant_grantedById_fkey',
          columns: ['grantedById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTAttempt',
        foreignKey: {
          name: 'CBTAttempt_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTAttempt',
        foreignKey: {
          name: 'CBTAttempt_examId_fkey',
          columns: ['examId'],
          references: { schema: 'public', table: 'CBTExam', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTAttemptQuestion',
        foreignKey: {
          name: 'CBTAttemptQuestion_attemptId_fkey',
          columns: ['attemptId'],
          references: { schema: 'public', table: 'CBTAttempt', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTAttemptQuestion',
        foreignKey: {
          name: 'CBTAttemptQuestion_sourceQuestionId_fkey',
          columns: ['sourceQuestionId'],
          references: { schema: 'public', table: 'CBTQuestion', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTExam',
        foreignKey: {
          name: 'CBTExam_courseId_fkey',
          columns: ['courseId'],
          references: { schema: 'public', table: 'Course', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTExam',
        foreignKey: {
          name: 'CBTExam_academicLevelId_fkey',
          columns: ['academicLevelId'],
          references: { schema: 'public', table: 'AcademicLevel', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTExam',
        foreignKey: {
          name: 'CBTExam_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTExamQuestion',
        foreignKey: {
          name: 'CBTExamQuestion_examId_fkey',
          columns: ['examId'],
          references: { schema: 'public', table: 'CBTExam', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTExamQuestion',
        foreignKey: {
          name: 'CBTExamQuestion_questionId_fkey',
          columns: ['questionId'],
          references: { schema: 'public', table: 'CBTQuestion', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTOption',
        foreignKey: {
          name: 'CBTOption_questionId_fkey',
          columns: ['questionId'],
          references: { schema: 'public', table: 'CBTQuestion', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTQuestion',
        foreignKey: {
          name: 'CBTQuestion_courseId_fkey',
          columns: ['courseId'],
          references: { schema: 'public', table: 'Course', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTQuestion',
        foreignKey: {
          name: 'CBTQuestion_topicId_fkey',
          columns: ['topicId'],
          references: { schema: 'public', table: 'CBTTopic', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTQuestion',
        foreignKey: {
          name: 'CBTQuestion_academicLevelId_fkey',
          columns: ['academicLevelId'],
          references: { schema: 'public', table: 'AcademicLevel', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTQuestion',
        foreignKey: {
          name: 'CBTQuestion_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CBTTopic',
        foreignKey: {
          name: 'CBTTopic_courseId_fkey',
          columns: ['courseId'],
          references: { schema: 'public', table: 'Course', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
