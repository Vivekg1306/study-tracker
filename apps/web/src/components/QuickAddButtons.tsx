interface QuickAddButtonsProps {
  onAdd: (minutes: number) => void;
  isLoading: boolean;
}

export default function QuickAddButtons({
  onAdd,
  isLoading,
}: QuickAddButtonsProps) {
  return (
    <div className="flex flex-col space-y-2">
      <div className="text-sm font-medium text-gray-700 mb-1">Quick Add</div>
      <div className="flex space-x-2">
        <button
          onClick={() => onAdd(15)}
          disabled={isLoading}
          className="btn btn-secondary btn-sm"
        >
          +15m
        </button>
        <button
          onClick={() => onAdd(30)}
          disabled={isLoading}
          className="btn btn-secondary btn-sm"
        >
          +30m
        </button>
        <button
          onClick={() => onAdd(60)}
          disabled={isLoading}
          className="btn btn-secondary btn-sm"
        >
          +1h
        </button>
      </div>
    </div>
  );
}


