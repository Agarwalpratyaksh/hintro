import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useBoardStore } from "../store/useBoardStore";
import { Navbar } from "../components/layout/Navbar";
import { Button } from "../components/ui/Button";
import { Trash2, Plus } from "lucide-react";
import type { Task } from "../types/board";

// card component that can be dragged
function SortableCard({
  card,
  onDelete,
}: {
  card: Task;
  onDelete: (id: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card._id,
    data: { type: "card", card, listId: card.listId },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`bg-white px-4 py-3 rounded-xl text-sm text-zinc-900 border border-zinc-200 shadow-sm hover:shadow-md cursor-grab group flex items-center justify-between transition-all duration-200 ${isDragging ? "ring-2 ring-zinc-500 ring-offset-2 rotate-2 scale-105 z-50 shadow-xl" : "hover:border-zinc-300"}`}
    >
      <span className="font-medium">{card.title}</span>
      <button
        onClick={() => onDelete(card._id)}
        onPointerDown={(e) => e.stopPropagation()}
        className="text-zinc-400 hover:text-red-500 opacity-0 group-hover:opacity-100 ml-2 shrink-0 transition-colors p-1 hover:bg-zinc-100 rounded"
        title="Delete card"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// wrapper so empty lists can still receive drops
function DroppableArea({
  listId,
  children,
  isEmpty,
}: {
  listId: string;
  children: React.ReactNode;
  isEmpty: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `list-${listId}`,
    data: { type: "list", listId },
  });

  return (
    <div
      ref={setNodeRef}
      className={`space-y-2 flex-1 overflow-y-auto rounded-lg pb-1 ${isEmpty ? "min-h-[60px]" : "min-h-[40px]"} ${isOver ? "bg-zinc-200/50" : ""}`}
    >
      {children}
      {isEmpty && (
        <div
          className={`text-center text-xs py-4 rounded-lg border border-dashed ${isOver ? "border-zinc-400 text-zinc-500" : "border-zinc-300 text-zinc-400"}`}
        >
          Drop cards here
        </div>
      )}
    </div>
  );
}

// helper to figure out which list a card or droppable belongs to
function getListId(
  id: string,
  lists: { _id: string; cards?: Task[] }[],
): string | null {
  if (id.startsWith("list-")) {
    const listId = id.replace("list-", "");
    return lists.find((l) => l._id === listId) ? listId : null;
  }
  for (const list of lists) {
    if (list.cards?.some((c) => c._id === id)) {
      return list._id;
    }
  }
  return null;
}

export default function BoardView() {
  const { boardId } = useParams<{ boardId: string }>();
  const {
    activeBoard,
    fetchBoard,
    createList,
    deleteList,
    inviteMember,
    createTask,
    deleteTask,
    moveTask,
    connectSocket,
    disconnectSocket,
    isLoading,
    error,
  } = useBoardStore();

  const [isAddingList, setIsAddingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [isInviting, setIsInviting] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [addingCardToList, setAddingCardToList] = useState<string | null>(null);
  const [newCardTitle, setNewCardTitle] = useState("");
  const [draggedCard, setDraggedCard] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  useEffect(() => {
    if (boardId) {
      fetchBoard(boardId);
      connectSocket(boardId);
    }
    return () => disconnectSocket();
  }, [boardId]);

  // --- form handlers ---

  const handleAddList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListTitle.trim() || !boardId) return;
    await createList(boardId, newListTitle);
    setNewListTitle("");
    setIsAddingList(false);
  };

  const handleDeleteList = async (listId: string) => {
    if (!confirm("Delete this list and all its cards?")) return;
    await deleteList(listId);
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !boardId) return;
    try {
      await inviteMember(boardId, inviteEmail);
      setInviteEmail("");
      setIsInviting(false);
      alert("Member invited!");
    } catch {
      alert("Failed to invite member");
    }
  };

  const handleAddCard = async (e: React.FormEvent, listId: string) => {
    e.preventDefault();
    if (!newCardTitle.trim() || !boardId) return;
    await createTask(boardId, listId, newCardTitle);
    setNewCardTitle("");
    setAddingCardToList(null);
  };

  const handleDeleteCard = async (taskId: string) => {
    await deleteTask(taskId);
  };

  // --- drag and drop handlers ---

  const onDragStart = (event: DragStartEvent) => {
    const card = event.active.data.current?.card as Task;
    if (card) setDraggedCard(card);
  };

  const onDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over || !activeBoard?.lists) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const fromListId = getListId(activeId, activeBoard.lists);
    const toListId = getListId(overId, activeBoard.lists);

    if (!fromListId || !toListId || fromListId === toListId) return;

    const fromList = activeBoard.lists.find((l) => l._id === fromListId)!;
    const toList = activeBoard.lists.find((l) => l._id === toListId)!;
    const fromCards = [...(fromList.cards || [])];
    const toCards = [...(toList.cards || [])];

    const cardIdx = fromCards.findIndex((c) => c._id === activeId);
    if (cardIdx === -1) return;
    const [card] = fromCards.splice(cardIdx, 1);

    const overIdx = toCards.findIndex((c) => c._id === overId);
    if (overIdx >= 0) {
      toCards.splice(overIdx, 0, { ...card, listId: toListId });
    } else {
      toCards.push({ ...card, listId: toListId });
    }

    const updatedLists = activeBoard.lists.map((l) => {
      if (l._id === fromListId) return { ...l, cards: fromCards };
      if (l._id === toListId) return { ...l, cards: toCards };
      return l;
    });
    useBoardStore.setState({
      activeBoard: { ...activeBoard, lists: updatedLists },
    });
  };

  const onDragEnd = (event: DragEndEvent) => {
    setDraggedCard(null);
    const { active, over } = event;
    if (!over || !activeBoard?.lists) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const listId = getListId(activeId, activeBoard.lists);
    if (!listId) return;
    const list = activeBoard.lists.find((l) => l._id === listId)!;
    const cards = [...(list.cards || [])];

    const oldIdx = cards.findIndex((c) => c._id === activeId);
    const newIdx = cards.findIndex((c) => c._id === overId);
    if (oldIdx !== -1 && newIdx !== -1 && oldIdx !== newIdx) {
      const reordered = arrayMove(cards, oldIdx, newIdx);
      const updatedLists = activeBoard.lists.map((l) =>
        l._id === listId ? { ...l, cards: reordered } : l,
      );
      useBoardStore.setState({
        activeBoard: { ...activeBoard, lists: updatedLists },
      });
    }

    const freshBoard = useBoardStore.getState().activeBoard;
    const finalList = freshBoard?.lists?.find((l) =>
      l.cards?.some((c) => c._id === activeId),
    );
    if (finalList) {
      const idx = (finalList.cards || []).findIndex((c) => c._id === activeId);
      moveTask(activeId, finalList._id, idx >= 0 ? idx : 0);
    }
  };

  // --- render ---

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-zinc-200 border-t-zinc-900"></div>
      </div>
    );
  }

  if (error || !activeBoard) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4">
        <h2 className="text-xl font-bold text-red-500 mb-2">
          Error loading board
        </h2>
        <p className="text-zinc-500 text-sm mb-4">
          {error || "Board not found"}
        </p>
        <Button onClick={() => window.location.reload()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="h-screen bg-zinc-50 flex flex-col overflow-hidden">
      <Navbar />

      <div className="flex-1 overflow-x-auto overflow-y-hidden px-4 py-5">
        {/* board header */}
        <div className="mb-5 flex items-center justify-between px-1">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            {activeBoard.title}
          </h1>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-500">
              {Array.isArray(activeBoard.members)
                ? activeBoard.members.length
                : 0}{" "}
              members
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsInviting(!isInviting)}
            >
              {isInviting ? "Cancel" : "Invite"}
            </Button>
            {isInviting && (
              <form onSubmit={handleInvite} className="flex gap-2">
                <input
                  type="email"
                  placeholder="member@email.com"
                  className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 shadow-sm placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/20"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                />
                <Button type="submit" size="sm">
                  Send
                </Button>
              </form>
            )}
          </div>
        </div>

        {/* lists */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
        >
          <div className="flex h-full items-start gap-4 pb-4 px-1">
            {activeBoard.lists?.map((list) => {
              const cards = list.cards || [];
              return (
                <div
                  key={list._id}
                  className="flex max-h-[calc(100vh-180px)] w-[300px] min-w-[300px] shrink-0 flex-col rounded-xl border border-zinc-200/60 bg-zinc-100/60 p-3.5 shadow-sm transition-shadow duration-200 hover:shadow-md"
                >
                  {/* list header */}
                  <div className="mb-3 flex items-center justify-between px-1">
                    <h3 className="text-sm font-semibold tracking-tight text-zinc-700">
                      {list.title}
                    </h3>
                    <button
                      onClick={() => handleDeleteList(list._id)}
                      className="text-zinc-400 hover:text-red-500 p-1 rounded hover:bg-zinc-200 transition-colors"
                      title="Delete list"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* cards area */}
                  <SortableContext
                    items={cards.map((c) => c._id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <DroppableArea
                      listId={list._id}
                      isEmpty={cards.length === 0}
                    >
                      {cards.map((card: Task) => (
                        <SortableCard
                          key={card._id}
                          card={card}
                          onDelete={handleDeleteCard}
                        />
                      ))}
                    </DroppableArea>
                  </SortableContext>

                  {/* add card */}
                  {addingCardToList === list._id ? (
                    <form
                      onSubmit={(e) => handleAddCard(e, list._id)}
                      className="mt-2"
                    >
                      <input
                        autoFocus
                        type="text"
                        className="mb-2 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 shadow-sm placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/20"
                        placeholder="Card title..."
                        value={newCardTitle}
                        onChange={(e) => setNewCardTitle(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <Button type="submit" size="sm">
                          Add
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setAddingCardToList(null);
                            setNewCardTitle("");
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <button
                      className="group mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-500 transition-all duration-200 hover:bg-white hover:text-zinc-800"
                      onClick={() => setAddingCardToList(list._id)}
                    >
                      <div className="flex h-5 w-5 items-center justify-center rounded bg-zinc-200/50 transition-colors group-hover:bg-zinc-200">
                        <Plus className="w-3.5 h-3.5" />
                      </div>
                      Add a card
                    </button>
                  )}
                </div>
              );
            })}

            {/* add list */}
            <div className="min-w-[280px] w-[280px] shrink-0">
              {!isAddingList ? (
                <button
                  className="w-full rounded-xl border border-dashed border-zinc-300 bg-white/50 px-4 py-3 text-left text-sm font-medium text-zinc-500 shadow-sm transition-all duration-200 hover:border-zinc-400 hover:bg-white hover:text-zinc-900 hover:shadow"
                  onClick={() => setIsAddingList(true)}
                >
                  <span className="flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    Add another list
                  </span>
                </button>
              ) : (
                <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-lg">
                  <form onSubmit={handleAddList}>
                    <input
                      autoFocus
                      type="text"
                      className="mb-2 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/20"
                      placeholder="List title..."
                      value={newListTitle}
                      onChange={(e) => setNewListTitle(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button type="submit" size="sm">
                        Add List
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setIsAddingList(false);
                          setNewListTitle("");
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>

          {/* ghost card shown while dragging */}
          <DragOverlay>
            {draggedCard ? (
              <div className="bg-white px-4 py-3 rounded-xl text-sm font-medium text-zinc-900 border border-zinc-300 shadow-2xl cursor-grabbing w-[300px] ring-2 ring-zinc-500 ring-offset-2 rotate-2 scale-105">
                {draggedCard.title}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}
