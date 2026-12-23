import { useEffect, useState } from 'react';
import { ClipboardText, PlusCircle, Trash } from 'phosphor-react';
import styles from './Tasks.module.css';
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";

interface ITasks {
  id: number;
  title: string;
  completed: boolean;
}

export default function Tasks() {
  const [newTask, setNewTask] = useState("");
  const [tasks, setTasks] = useState(Array<ITasks>);
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState("");

  const localTasks = JSON.parse(localStorage.getItem("tasks")!);
  if (!localTasks) localStorage.setItem("tasks", JSON.stringify(tasks));

  function handleNewTaskChange(event: React.FormEvent<HTMLInputElement>) {
    event.preventDefault();

    setNewTask(event.currentTarget.value);
  }

  function handleCreateNewTask(event: React.FormEvent<HTMLButtonElement>) {
    event?.preventDefault();

    const newTaskObject = {
      id: new Date().getTime(),
      title: newTask.trim(),
      completed: false,
    };

    setTasks([...tasks, newTaskObject]);
    setNewTask("");
  }

  function handleCheckTask(event: React.FormEvent<HTMLInputElement>) {
    const { checked } = event.currentTarget;

    const newTasks = tasks.map((task) => {
      if (task.id === Number(event.currentTarget.id)) {
        task.completed = checked;
      }
      return task;
    });

    const orderedTasks = newTasks.sort((a, b) => {
      if (a.completed && !b.completed) return 1;
      if (!a.completed && b.completed) return -1;
      return 0;
    });

    setTasks(orderedTasks);
  }

  function getConcluedTasks() {
    return tasks.filter((task) => task.completed).length;
  }

  function handleDeleteTask(taskId: number) {
    const newTasks = tasks.filter((task) => {
      return task.id !== Number(taskId);
    });

    setTasks(newTasks);
  }

  function handleStartEditing(task: ITasks) {
    setEditingTaskId(task.id);
    setEditingTitle(task.title);
  }

  function handleSaveEditing() {
    const title = editingTitle.trim();

    // Um título vazio descarta a edição e mantém o título original
    if (title !== "") {
      setTasks(
        tasks.map((task) =>
          task.id === editingTaskId ? { ...task, title } : task
        )
      );
    }

    setEditingTaskId(null);
  }

  function handleEditingKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;

    // Enter salva através do onBlur; Esc cancela
    if (event.key === "Enter") event.currentTarget.blur();
    if (event.key === "Escape") setEditingTaskId(null);
  }

  useEffect(() => {
    const localTasks = JSON.parse(localStorage.getItem("tasks")!);
    if (localTasks.length > 0) setTasks(localTasks);
  }, []);

  useEffect(() => {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }, [tasks]);

  const isTaskEmpty = newTask.trim() === "";

  const onDragEnd = (result: any) => {
    if (!result.destination) return;

    const tasksCopy = Array.from(tasks);
    const [reorderedTask] = tasksCopy.splice(result.source.index, 1);
    tasksCopy.splice(result.destination.index, 0, reorderedTask);

    setTasks(tasksCopy);
  };

  return (
    <>
      <form className={styles.form}>
        <div className={styles.content}>
          <input
            value={newTask}
            className={styles.input}
            type="text"
            placeholder="Adicione uma nova tarefa"
            onChange={handleNewTaskChange}
          />
          <button
            className={styles.button}
            type="submit"
            onClick={handleCreateNewTask}
            disabled={isTaskEmpty}
          >
            Criar
            <PlusCircle size={20} />
          </button>
        </div>
      </form>
      <main className={styles.main}>
        <div className={styles.infos}>
          <span className={styles.infoCreated}>
            Tarefas criadas
            <span className={styles.infoNumbers}>{tasks.length}</span>
          </span>
          <span className={styles.infoCompleted}>
            Concluídas
            <span className={styles.infoNumbers}>
              {tasks.length === 0
                ? "0"
                : `${getConcluedTasks()} de ${tasks.length}`}
            </span>
          </span>
        </div>
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="tasks" type="list" direction="vertical">
            {(provided) => (
              <div
                className={styles.taskList}
                ref={provided.innerRef}
                {...provided.droppableProps}
              >
                {tasks.length !== 0 ? (
                  tasks.map((task, index) => (
                    <Draggable
                      key={task.id}
                      draggableId={task.id.toString()}
                      index={index}
                      // O drag bloqueia a perda de foco, que é o que salva a edição
                      isDragDisabled={editingTaskId !== null}
                    >
                      {(provided) => (
                        <div
                          key={task.id}
                          className={styles.taskContent}
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                        >
                          <div className={styles.task}>
                            <label
                              className={styles.check}
                              htmlFor={task.id.toString()}
                            >
                              <input
                                id={task.id.toString()}
                                type="checkbox"
                                aria-label={`Concluir tarefa: ${task.title}`}
                                defaultChecked={task.completed}
                                onChange={handleCheckTask}
                              />
                            </label>
                            {editingTaskId === task.id ? (
                              <input
                                className={styles.editInput}
                                type="text"
                                aria-label="Editar tarefa"
                                autoFocus
                                value={editingTitle}
                                onChange={(event) =>
                                  setEditingTitle(event.target.value)
                                }
                                onBlur={handleSaveEditing}
                                onKeyDown={handleEditingKeyDown}
                              />
                            ) : (
                              // span em vez de button: a lib não inicia o drag a partir de botões
                              <span
                                className={`${styles.taskTitle} ${
                                  task.completed ? styles.taskCompleted : ""
                                }`}
                                role="button"
                                tabIndex={0}
                                title="Clique para editar"
                                onClick={() => handleStartEditing(task)}
                                onKeyDown={(event) => {
                                  if (event.key !== "Enter") return;
                                  event.preventDefault();
                                  handleStartEditing(task);
                                }}
                              >
                                {task.title}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            className={styles.trash}
                            onClick={() => handleDeleteTask(task.id)}
                          >
                            <Trash id={task.id.toString()} size={20} />
                          </button>
                        </div>
                      )}
                    </Draggable>
                  ))
                ) : (
                  <div className={styles.emptyContent}>
                    <ClipboardText size={72} className={styles.emptyImage} />
                    <p className={styles.parag1}>
                      Você ainda não tem tarefas cadastradas
                    </p>
                    <p className={styles.parag2}>
                      Crie tarefas e organize seus itens a fazer
                    </p>
                  </div>
                )}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </main>
    </>
  );
}
