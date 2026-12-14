export type Entry = {
  id: string;
  section: string;
  kind: string;
  preview_path: string | null;
  photo_width: number | null;
  photo_height: number | null;
  position: number;
  title: string | null;
  body: string | null;
  photo_path: string | null;
  photo_alt: string | null;
  track_url: string | null;
};

type ReadOnlyTable<Row> = {
  Row: Row;
  Insert: never;
  Update: never;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      album_members: ReadOnlyTable<{ user_id: string }>;
      album_entries: ReadOnlyTable<Entry>;
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
