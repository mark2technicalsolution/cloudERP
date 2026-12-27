import React, { useState } from 'react';
import {
  X,
  CheckSquare,
  CheckCircle2,
  Plus,
  Calendar,
  User,
  Building2,
  TrendingUp,
  Clock,
  Activity,
  FileText,
} from 'lucide-react';
import {
  useGetOpportunityTasksQuery,
  useCreateCrmTaskMutation,
  useCompleteCrmTaskMutation,
  useGetCrmActivitiesQuery,
} from '../../../api/sales-crm/crm.api';
import { resolveAuditActor, resolveAuditTimestamp } from '../../../utils/auditDisplay';

export default function OpportunityDetailDrawer({
  isOpen,
  onClose,
  opportunity,
  companyId,
  onTasksChanged,
  onCreateQuotation,
}) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [dueDate, setDueDate] = useState(
    () => new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );

  const oppId = opportunity?.id;

  const {
    data: tasksRes,
    isLoading: isTasksLoading,
    refetch: refetchTasks,
  } = useGetOpportunityTasksQuery(
    { id: oppId, companyId },
    { skip: !isOpen || !oppId }
  );

  const { data: activitiesRes } = useGetCrmActivitiesQuery(
    { entityType: 'OPPORTUNITY', entityId: oppId, companyId },
    { skip: !isOpen || !oppId }
  );

  const [createTask, { isLoading: isCreating }] = useCreateCrmTaskMutation();
  const [completeTask] = useCompleteCrmTaskMutation();

  if (!isOpen || !opportunity) return null;

  const toArray = (res) => {
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.data?.content)) return res.data.content;
    return [];
  };

  const tasks = toArray(tasksRes);
  const activities = toArray(activitiesRes);

  const handleInlineCreate = async (e) => {
    e.preventDefault();
    if (!title.trim() || !oppId) return;
    try {
      await createTask({
        companyId,
        data: {
          entityType: 'OPPORTUNITY',
          entityId: oppId,
          taskType: 'FOLLOW_UP',
          title: title.trim(),
          priority,
          dueDate: dueDate || null,
        },
      }).unwrap();
      setTitle('');
      refetchTasks();
      onTasksChanged?.();
    } catch (err) {
      console.error('Failed to create opportunity task:', err);
    }
  };

  const handleComplete = async (taskId) => {
    try {
      await completeTask({ id: taskId, companyId }).unwrap();
      refetchTasks();
      onTasksChanged?.();
    } catch (err) {
      console.error('Failed to complete task:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]">
      <div className="w-full max-w-xl bg-white dark:bg-[#161922] h-full shadow-sm border-l border-zinc-200 dark:border-[#2A2F3D] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-[#2A2F3D] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {opportunity.opportunityCode && (
                <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                  {opportunity.opportunityCode}
                </span>
              )}
              {opportunity.currentStageName && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-zinc-100 dark:bg-[#1C202B] text-zinc-700 dark:text-[#E6E8EE]">
                  {opportunity.currentStageName}
                </span>
              )}
            </div>
            <h2 className="text-base font-bold text-zinc-900 dark:text-white mt-1.5 truncate">
              {opportunity.opportunityName || opportunity.title || 'Opportunity Details'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onCreateQuotation && (
              <button
                type="button"
                onClick={() => onCreateQuotation(opportunity)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-sm cursor-pointer"
              >
                <FileText size={13} /> Create Quotation
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#1C202B]"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Deal Snapshot */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#1D212C] border border-zinc-200/70 dark:border-[#2A2F3D]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Deal Value</p>
              <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                ₹{Number(opportunity.dealValue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#1D212C] border border-zinc-200/70 dark:border-[#2A2F3D]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Win Probability</p>
              <p className="text-sm font-bold text-zinc-900 dark:text-white mt-0.5 flex items-center gap-1">
                <TrendingUp size={13} className="text-primary" />
                {opportunity.probabilityPct ?? 0}%
              </p>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#1D212C] border border-zinc-200/70 dark:border-[#2A2F3D]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Account</p>
              <p className="text-xs font-semibold text-zinc-800 dark:text-[#E6E8EE] mt-0.5 truncate flex items-center gap-1">
                <Building2 size={12} className="text-zinc-400 shrink-0" />
                {opportunity.accountName || '—'}
              </p>
            </div>
          </div>

          {/* Audit Log */}
          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-zinc-50/70 dark:bg-[#1D212C] border border-zinc-200/70 dark:border-[#2A2F3D] text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Created By</p>
              <p className="font-semibold text-zinc-800 dark:text-[#E6E8EE] mt-0.5">{resolveAuditActor(opportunity, 'created', 'System')}</p>
              <p className="text-[11px] text-zinc-500 dark:text-[#A0A6B5]">{resolveAuditTimestamp(opportunity, 'created', '—')}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Last Updated By</p>
              <p className="font-semibold text-zinc-800 dark:text-[#E6E8EE] mt-0.5">{resolveAuditActor(opportunity, 'updated', 'System')}</p>
              <p className="text-[11px] text-zinc-500 dark:text-[#A0A6B5]">{resolveAuditTimestamp(opportunity, 'updated', '—')}</p>
            </div>
          </div>

          {/* Tasks Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] flex items-center gap-1.5">
                <CheckSquare size={14} className="text-primary" />
                Follow-Up Tasks ({tasks.length})
              </h3>
            </div>

            {/* Inline Quick Task Form */}
            <form
              onSubmit={handleInlineCreate}
              className="p-3 rounded-xl bg-zinc-50 dark:bg-[#1D212C] border border-zinc-200/80 dark:border-[#2A2F3D] space-y-2.5"
            >
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Add a follow-up task for this deal..."
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#161922] text-zinc-900 dark:text-white"
              />
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#161922] text-zinc-800 dark:text-[#E6E8EE]"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#161922] text-zinc-800 dark:text-[#E6E8EE]"
                />
                <button
                  type="submit"
                  disabled={isCreating || !title.trim()}
                  className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary/90 disabled:opacity-50"
                >
                  <Plus size={13} /> {isCreating ? 'Adding...' : 'Add Task'}
                </button>
              </div>
            </form>

            {/* Task List */}
            {isTasksLoading ? (
              <p className="text-xs text-zinc-400 py-4 text-center">Loading linked tasks...</p>
            ) : tasks.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-zinc-200 dark:border-[#2A2F3D] text-center text-xs text-zinc-400">
                No follow-up tasks linked to this opportunity yet.
              </div>
            ) : (
              <div className="space-y-2">
                {tasks.map((t) => {
                  const isCompleted = t.status === 'COMPLETED';
                  const due = t.dueDate ? new Date(t.dueDate) : null;
                  const isOverdue = due && due < new Date() && !isCompleted;
                  return (
                    <div
                      key={t.id}
                      className="p-3 rounded-xl border border-zinc-200/80 dark:border-[#2A2F3D] bg-white dark:bg-[#1D212C] flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => !isCompleted && handleComplete(t.id)}
                          disabled={isCompleted}
                          className={`mt-0.5 shrink-0 transition-colors ${
                            isCompleted ? 'text-emerald-500' : 'text-zinc-400 hover:text-emerald-500'
                          }`}
                          title={isCompleted ? 'Completed' : 'Mark Completed'}
                        >
                          {isCompleted ? <CheckCircle2 size={16} /> : <CheckSquare size={16} />}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-semibold ${
                              isCompleted
                                ? 'line-through text-zinc-400'
                                : 'text-zinc-900 dark:text-white'
                            }`}
                          >
                            {t.title}
                          </p>
                          <div className="flex items-center gap-3 mt-1 text-[11px] text-zinc-500 flex-wrap">
                            <span
                              className={`inline-flex items-center gap-1 ${
                                isOverdue ? 'text-rose-500 font-bold' : ''
                              }`}
                            >
                              <Clock size={11} />
                              {due ? due.toLocaleDateString('en-IN') : '—'}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <User size={11} />
                              {t.assignedToUsername || (t.assignedToUserId ? 'Assigned Rep' : 'Unassigned')}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                          isCompleted
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                        }`}
                      >
                        {t.status || 'PENDING'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Activities Snapshot */}
          <div className="space-y-2.5 pt-2 border-t border-zinc-100 dark:border-[#2A2F3D]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] flex items-center gap-1.5">
              <Activity size={14} className="text-emerald-500" />
              Recent Activities ({activities.length})
            </h3>
            {activities.length === 0 ? (
              <p className="text-xs text-zinc-400">No activities logged on this opportunity yet.</p>
            ) : (
              <div className="space-y-2">
                {activities.slice(0, 5).map((act) => (
                  <div
                    key={act.id}
                    className="p-2.5 rounded-lg bg-zinc-50 dark:bg-[#1D212C] border border-zinc-200/60 dark:border-[#2A2F3D] text-xs"
                  >
                    <p className="font-semibold text-zinc-800 dark:text-[#E6E8EE]">{act.subject || act.activityType}</p>
                    {act.description && (
                      <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-2">{act.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
