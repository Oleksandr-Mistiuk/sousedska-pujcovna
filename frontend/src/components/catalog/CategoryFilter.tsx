import type { Category, CategoryFilter as CategoryFilterValue } from '../../types/item.ts';
import { Chip } from '../ui/Chip.tsx';

interface CategoryFilterProps {
  categories: Category[];
  selectedId: CategoryFilterValue;
  onChange: (categoryId: CategoryFilterValue) => void;
}

export function CategoryFilter({ categories, selectedId, onChange }: CategoryFilterProps) {
  return (
    <div role="group" aria-label="Kategorie" className="mb-4.5 flex flex-wrap gap-2">
      <Chip
        isSelected={selectedId === null}
        onClick={() => {
          onChange(null);
        }}
      >
        Vše
      </Chip>
      {categories.map((category) => (
        <Chip
          key={category.id}
          isSelected={selectedId === category.id}
          onClick={() => {
            onChange(category.id);
          }}
        >
          {category.name}
        </Chip>
      ))}
    </div>
  );
}
