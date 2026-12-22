import { useState } from "react";
import Button from "../components/Button";
import Spinner from "../components/Spinner";
import PageHeader from "../components/PageHeader";
import Panel, { PanelEmpty } from "../components/Panel";
import Plus from "../assets/icons/plus.svg?react";
import Edit from "../assets/icons/edit.svg?react";
import Trash from "../assets/icons/trash.svg?react";
import CategoryDrawer from "../components/category/CategoryDrawer";
import DeleteCategoryModal from "../components/category/DeleteCategoryModal";
import { useListCategories } from "../hooks/category";
import type { CategoryItem } from "../api/types/category";

export default function Categories() {
  const { data, loading, error } = useListCategories();
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(
    null,
  );
  const [deletingCategory, setDeletingCategory] = useState<CategoryItem | null>(
    null,
  );

  const categories = data?.listCategories ?? [];

  function handleOpenCreate() {
    setEditingCategory(null);
    setShowForm(true);
  }

  function handleEdit(category: CategoryItem) {
    setDeletingCategory(null);
    setEditingCategory(category);
    setShowForm(true);
  }

  function handleDelete(category: CategoryItem) {
    setShowForm(false);
    setEditingCategory(null);
    setDeletingCategory(category);
  }

  function handleCloseDrawer() {
    setShowForm(false);
    setEditingCategory(null);
  }

  const incomeCategories = categories.filter((c) => c.type === "INCOME");
  const expenseCategories = categories.filter((c) => c.type === "EXPENSE");

  return (
    <>
      <PageHeader
        title="Categorias"
        meta={<span>Classificam receitas e despesas nos lançamentos e análises</span>}
        actions={
          <Button onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nova categoria
          </Button>
        }
      />

      <CategoryDrawer
        open={showForm}
        onClose={handleCloseDrawer}
        category={editingCategory}
      />

      <DeleteCategoryModal
        open={deletingCategory !== null}
        category={deletingCategory}
        onClose={() => setDeletingCategory(null)}
      />

      {loading ? (
        <Spinner />
      ) : error ? (
        <Panel>
          <p className="text-sm text-error">Erro ao carregar categorias.</p>
        </Panel>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <CategoryGroup
            title="Despesas"
            categories={expenseCategories}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
          <CategoryGroup
            title="Receitas"
            categories={incomeCategories}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        </div>
      )}
    </>
  );
}

function CategoryGroup({
  title,
  categories,
  onEdit,
  onDelete,
}: {
  title: string;
  categories: CategoryItem[];
  onEdit: (category: CategoryItem) => void;
  onDelete: (category: CategoryItem) => void;
}) {
  return (
    <Panel flush title={title} description={String(categories.length)}>
      {categories.length === 0 ? (
        <PanelEmpty>Nenhuma categoria cadastrada.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-primary-border">
          {categories.map((category) => (
            <CategoryRow
              key={category.id}
              category={category}
              onEdit={() => onEdit(category)}
              onDelete={() => onDelete(category)}
            />
          ))}
        </ul>
      )}
    </Panel>
  );
}

function CategoryRow({
  category,
  onEdit,
  onDelete,
}: {
  category: CategoryItem;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="group flex h-11 items-center justify-between gap-3 px-4 transition-colors hover:bg-hover-background/50">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: category.color }}
          aria-hidden="true"
        />
        <span className="truncate text-sm text-primary-text">
          {category.name}
        </span>
      </div>
      <div className="flex gap-0.5 opacity-35 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Editar categoria ${category.name}`}
          title="Editar"
          onClick={onEdit}
        >
          <Edit className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Excluir categoria ${category.name}`}
          title="Excluir"
          onClick={onDelete}
          className="hover:text-error"
        >
          <Trash className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}
