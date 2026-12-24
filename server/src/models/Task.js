const mongoose = require('mongoose')
const {
  ALL_TASK_STATUSES,
  TASK_STATUSES,
  ALL_TASK_PRIORITIES,
  TASK_PRIORITIES,
} = require('../utils/constants')

const historyEntrySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
    },
    fromStatus: {
      type: String,
      default: '',
      trim: true,
    },
    toStatus: {
      type: String,
      default: '',
      trim: true,
    },
    reason: {
      type: String,
      default: '',
      trim: true,
    },
    note: {
      type: String,
      default: '',
      trim: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
)

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    priority: {
      type: String,
      enum: ALL_TASK_PRIORITIES,
      default: TASK_PRIORITIES.MEDIUM,
      required: true,
    },
    developer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ALL_TASK_STATUSES,
      default: TASK_STATUSES.TODO,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    history: {
      type: [historyEntrySchema],
      default: [],
    },
  },
  { timestamps: true },
)

const Task = mongoose.model('Task', taskSchema)

module.exports = { Task }
