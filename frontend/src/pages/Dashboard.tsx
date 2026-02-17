import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, LayoutDashboard } from "lucide-react";
import { useBoardStore } from "../store/useBoardStore";
import { Navbar } from "../components/layout/Navbar";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";

const Dashboard = () => {
  const { boards, fetchBoards, createBoard, deleteBoard, isLoading } =
    useBoardStore();
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newBoardTitle, setNewBoardTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchBoards();
  }, [fetchBoards]);

  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardTitle.trim()) return;

    setIsCreating(true);
    try {
      await createBoard(newBoardTitle);
      setNewBoardTitle("");
      setIsModalOpen(false);
    } catch (error) {
      console.error("Failed to create board", error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteBoard = async (e: React.MouseEvent, boardId: string) => {
    e.stopPropagation();
    if (
      !confirm(
        "Are you sure you want to delete this board? All lists and tasks will be removed.",
      )
    )
      return;
    try {
      await deleteBoard(boardId);
    } catch (error) {
      console.error("Failed to delete board", error);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50">
      <Navbar />

      <main className="app-container py-10">
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
            Your Boards
          </h2>
          <Button
            onClick={() => setIsModalOpen(true)}
            size="sm"
            className="px-4"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Board
          </Button>
        </div>

        {isLoading && boards.length === 0 ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-zinc-200 border-t-zinc-900"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {boards.map((board) => (
              <div
                key={board._id}
                onClick={() => navigate(`/board/${board._id}`)}
                className="group flex h-40 cursor-pointer flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <h3 className="flex-1 truncate text-base font-semibold leading-tight tracking-tight text-zinc-900">
                    {board.title}
                  </h3>
                  <button
                    onClick={(e) => handleDeleteBoard(e, board._id)}
                    className="rounded-md p-1.5 text-zinc-400 opacity-0 transition-colors group-hover:opacity-100 hover:bg-zinc-50 hover:text-red-500"
                    title="Delete board"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm font-medium text-zinc-500">
                  {Array.isArray(board.members)
                    ? `${board.members.length} members`
                    : "Private"}
                </p>
              </div>
            ))}

            {boards.length === 0 && !isLoading && (
              <div className="col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-200 bg-white py-20 text-zinc-500">
                <div className="mb-4 rounded-full bg-zinc-50 p-4">
                  <LayoutDashboard className="w-8 h-8 text-zinc-400" />
                </div>
                <h3 className="mb-2 text-xl font-semibold tracking-tight text-zinc-900">
                  No boards created
                </h3>
                <p className="mb-7 max-w-sm text-center text-sm text-zinc-500 sm:text-base">
                  Create your first board to start organizing tasks and
                  collaborating with your team.
                </p>
                <Button onClick={() => setIsModalOpen(true)} className="px-6">
                  Create Board
                </Button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Create Board Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold tracking-tight text-zinc-900">
              New Board
            </h3>
            <form onSubmit={handleCreateBoard}>
              <div className="mb-5">
                <Input
                  label="Board Title"
                  placeholder="e.g. Project Roadmap"
                  value={newBoardTitle}
                  onChange={(e) => setNewBoardTitle(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  isLoading={isCreating}
                  disabled={!newBoardTitle.trim()}
                  className="px-4"
                >
                  Create Board
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
