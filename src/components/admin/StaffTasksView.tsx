import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Plus, X } from 'lucide-react';
import type { TaskStatus } from '../../types/realEstate';
import { useSpringTown } from '../../services/store';
import { validateTaskInput } from '../../utils/realEstateLogic';
import { StaffToolRibbon } from './StaffToolRibbon';

const STATUS_TABS: (TaskStatus | 'Tất cả')[] = [
  'Chưa xong',
  'Quá hạn',
  'Đang làm',
  'Hoàn thành',
  'Tất cả',
];

export function StaffTasksView() {
  const { tasks, staff, addTask, updateTaskStatus } = useSpringTown();

  const [assigneeFilter, setAssigneeFilter] = useState<string>('Tất cả');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'Tất cả'>('Tất cả');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignee, setAssignee] = useState(staff[1]?.name ?? 'Nhân viên 1');
  const [dueLabel, setDueLabel] = useState('Hôm nay 17:00');
  const [priority, setPriority] = useState<'Cao' | 'Trung bình' | 'Thấp'>('Cao');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (assigneeFilter !== 'Tất cả' && t.assignee !== assigneeFilter) return false;
      if (statusFilter === 'Chưa xong') {
        return t.status === 'Chưa xong' || t.status === 'Đang làm' || t.status === 'Quá hạn';
      }
      if (statusFilter !== 'Tất cả' && t.status !== statusFilter) return false;
      return true;
    });
  }, [tasks, assigneeFilter, statusFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateTaskInput({ title, assignee });
    if (!check.valid) {
      setErrorMsg(Object.values(check.errors)[0] ?? 'Vui lòng kiểm tra lại thông tin công việc.');
      return;
    }
    setErrorMsg(null);
    addTask({
      title: title.trim(),
      description: description.trim() || 'Theo dõi tiến độ chăm sóc khách hàng Vinhomes Mỹ Lâm.',
      assignee,
      dueLabel: dueLabel.trim() || 'Hôm nay',
      status: 'Chưa xong',
      priority,
    });
    setTitle('');
    setDescription('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <StaffToolRibbon />

      {/* Staff filter & Status tabs matching Screenshot #14 */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-[260px]">
            <label htmlFor="task-staff-filter" className="text-xs font-semibold text-[#5A6760] shrink-0">
              Nhân viên
            </label>
            <select
              id="task-staff-filter"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="flex-1 max-w-md h-10 px-3.5 text-sm bg-white border border-[#E2DBC8] rounded-xl"
            >
              <option value="Tất cả">Tất cả nhân viên</option>
              {staff.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 h-10 px-4 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] rounded-xl cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Thêm công việc
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-[#0E5B45] text-white'
                  : 'bg-[#EBE5D5] text-[#4B5852] hover:text-[#15241F]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Tasks List or Empty State */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white border border-[#E7E1CF] rounded-2xl p-10 text-center space-y-4">
          <p className="text-sm text-[#5A6760]">Không có công việc nào trong mục này.</p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 h-10 px-5 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] rounded-xl cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Thêm công việc
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E7E1CF] rounded-2xl divide-y divide-[#F0ECE0] shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
          {filteredTasks.map((task) => {
            const done = task.status === 'Hoàn thành';
            return (
              <div
                key={task.id}
                className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#FAF8F2]"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    aria-label={`Đổi trạng thái ${task.title}`}
                    onClick={() => updateTaskStatus(task.id, done ? 'Đang làm' : 'Hoàn thành')}
                    className={`mt-0.5 cursor-pointer shrink-0 ${
                      done ? 'text-[#0E5B45]' : 'text-[#8A948E] hover:text-[#0E5B45]'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold ${
                        done ? 'line-through text-[#7A847E]' : 'text-[#15241F]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-[#5A6760] mt-0.5">{task.description}</p>
                    <p className="text-[11px] text-[#6B766F] mt-1">
                      Phụ trách: <strong className="text-[#15241F]">{task.assignee}</strong> · Hạn:{' '}
                      <span
                        className={
                          task.status === 'Quá hạn' ? 'text-[#B91C1C] font-semibold' : ''
                        }
                      >
                        {task.dueLabel}
                      </span>{' '}
                      · Ưu tiên {task.priority}
                    </p>
                  </div>
                </div>

                <select
                  aria-label={`Trạng thái công việc ${task.title}`}
                  value={task.status}
                  onChange={(e) => updateTaskStatus(task.id, e.target.value as TaskStatus)}
                  className="h-8 px-2.5 text-xs font-semibold bg-[#FAF8F2] border border-[#DDD6C3] rounded-lg shrink-0"
                >
                  <option value="Chưa xong">Chưa xong</option>
                  <option value="Đang làm">Đang làm</option>
                  <option value="Quá hạn">Quá hạn</option>
                  <option value="Hoàn thành">Hoàn thành</option>
                </select>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Task Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Thêm công việc mới"
        >
          <div className="bg-white border border-[#E7E1CF] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#15241F]">Thêm công việc mới</h3>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#5A6760] hover:bg-[#F5F2E8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="new-task-title" className="block text-xs font-semibold mb-1">
                  Tiêu đề công việc
                </label>
                <input
                  id="new-task-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Gửi bảng tính dòng tiền căn A-012"
                  className="w-full h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl"
                />
              </div>
              <div>
                <label htmlFor="new-task-desc" className="block text-xs font-semibold mb-1">
                  Mô tả chi tiết
                </label>
                <textarea
                  id="new-task-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ghi chú hạng mục cần hoàn thành..."
                  className="w-full p-3 text-sm border border-[#DDD6C3] rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-task-assignee" className="block text-xs font-semibold mb-1">
                    Giao cho
                  </label>
                  <select
                    id="new-task-assignee"
                    value={assignee}
                    onChange={(e) => setAssignee(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl bg-white"
                  >
                    {staff.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="new-task-priority" className="block text-xs font-semibold mb-1">
                    Mức ưu tiên
                  </label>
                  <select
                    id="new-task-priority"
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as 'Cao' | 'Trung bình' | 'Thấp')
                    }
                    className="w-full h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl bg-white"
                  >
                    <option value="Cao">Cao</option>
                    <option value="Trung bình">Trung bình</option>
                    <option value="Thấp">Thấp</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="new-task-due" className="block text-xs font-semibold mb-1">
                  Thời hạn
                </label>
                <input
                  id="new-task-due"
                  type="text"
                  value={dueLabel}
                  onChange={(e) => setDueLabel(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl"
                />
              </div>
              {errorMsg && (
                <p role="alert" className="text-xs text-[#B91C1C]">
                  {errorMsg}
                </p>
              )}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-10 px-4 text-xs font-semibold text-[#5A6760] hover:bg-[#F5F2E8] rounded-xl cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] rounded-xl cursor-pointer"
                >
                  Lưu công việc
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
