export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      article_feedback: {
        Row: {
          article_id: string;
          created_at: string;
          helpful: boolean;
          id: string;
          reason: string | null;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          created_at?: string;
          helpful: boolean;
          id?: string;
          reason?: string | null;
        };
        Update: {
          article_id?: string;
          created_at?: string;
          helpful?: boolean;
          id?: string;
          reason?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'article_feedback_article_id_fkey';
            columns: ['article_id'];
            isOneToOne: false;
            referencedRelation: 'article_feedback_summary';
            referencedColumns: ['article_id'];
          },
          {
            foreignKeyName: 'article_feedback_article_id_fkey';
            columns: ['article_id'];
            isOneToOne: false;
            referencedRelation: 'articles';
            referencedColumns: ['id'];
          },
        ];
      };
      article_tags: {
        Row: {
          article_id: string;
          created_at: string;
          tag_id: string;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          created_at?: string;
          tag_id: string;
        };
        Update: {
          article_id?: string;
          created_at?: string;
          tag_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'article_tags_article_id_fkey';
            columns: ['article_id'];
            isOneToOne: false;
            referencedRelation: 'article_feedback_summary';
            referencedColumns: ['article_id'];
          },
          {
            foreignKeyName: 'article_tags_article_id_fkey';
            columns: ['article_id'];
            isOneToOne: false;
            referencedRelation: 'articles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'article_tags_tag_id_fkey';
            columns: ['tag_id'];
            isOneToOne: false;
            referencedRelation: 'tags';
            referencedColumns: ['id'];
          },
        ];
      };
      article_views: {
        Row: {
          article_id: string;
          id: string;
          viewed_at: string;
          visitor_hash: string | null;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          id?: string;
          viewed_at?: string;
          visitor_hash?: string | null;
        };
        Update: {
          article_id?: string;
          id?: string;
          viewed_at?: string;
          visitor_hash?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'article_views_article_id_fkey';
            columns: ['article_id'];
            isOneToOne: false;
            referencedRelation: 'article_feedback_summary';
            referencedColumns: ['article_id'];
          },
          {
            foreignKeyName: 'article_views_article_id_fkey';
            columns: ['article_id'];
            isOneToOne: false;
            referencedRelation: 'articles';
            referencedColumns: ['id'];
          },
        ];
      };
      articles: {
        Row: {
          author_id: string | null;
          category_id: string;
          content: string;
          cover_image_url: string | null;
          created_at: string;
          description: string;
          difficulty: Database['public']['Enums']['difficulty_level'] | null;
          id: string;
          is_featured: boolean;
          published_at: string | null;
          reading_time_minutes: number;
          search: unknown;
          seo_description: string | null;
          seo_title: string | null;
          slug: string;
          status: Database['public']['Enums']['content_status'];
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          category_id: string;
          content?: string;
          cover_image_url?: string | null;
          created_at?: string;
          description?: string;
          difficulty?: Database['public']['Enums']['difficulty_level'] | null;
          id?: string;
          is_featured?: boolean;
          published_at?: string | null;
          reading_time_minutes?: number;
          search?: never;
          seo_description?: string | null;
          seo_title?: string | null;
          slug: string;
          status?: Database['public']['Enums']['content_status'];
          title: string;
          updated_at?: string;
        };
        Update: {
          author_id?: string | null;
          category_id?: string;
          content?: string;
          cover_image_url?: string | null;
          created_at?: string;
          description?: string;
          difficulty?: Database['public']['Enums']['difficulty_level'] | null;
          id?: string;
          is_featured?: boolean;
          published_at?: string | null;
          reading_time_minutes?: number;
          search?: never;
          seo_description?: string | null;
          seo_title?: string | null;
          slug?: string;
          status?: Database['public']['Enums']['content_status'];
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'articles_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'articles_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'articles_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'category_summaries';
            referencedColumns: ['id'];
          },
        ];
      };
      bookmarks: {
        Row: {
          article_id: string;
          created_at: string;
          id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          created_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          article_id?: string;
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'bookmarks_article_id_fkey';
            columns: ['article_id'];
            isOneToOne: false;
            referencedRelation: 'article_feedback_summary';
            referencedColumns: ['article_id'];
          },
          {
            foreignKeyName: 'bookmarks_article_id_fkey';
            columns: ['article_id'];
            isOneToOne: false;
            referencedRelation: 'articles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'bookmarks_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      categories: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          name: string;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string;
          id?: string;
          name: string;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          name?: string;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      curriculum_lessons: {
        Row: {
          article_id: string;
          module_id: string;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          module_id: string;
          position: number;
        };
        Update: {
          article_id?: string;
          module_id?: string;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'curriculum_lessons_article_id_fkey';
            columns: ['article_id'];
            isOneToOne: true;
            referencedRelation: 'article_feedback_summary';
            referencedColumns: ['article_id'];
          },
          {
            foreignKeyName: 'curriculum_lessons_article_id_fkey';
            columns: ['article_id'];
            isOneToOne: true;
            referencedRelation: 'articles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'curriculum_lessons_module_id_fkey';
            columns: ['module_id'];
            isOneToOne: false;
            referencedRelation: 'curriculum_modules';
            referencedColumns: ['id'];
          },
        ];
      };
      curriculum_modules: {
        Row: {
          category_id: string;
          created_at: string;
          description: string;
          id: string;
          position: number;
          published_at: string | null;
          slug: string;
          status: Database['public']['Enums']['content_status'];
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          created_at?: string;
          description?: string;
          id?: string;
          position: number;
          published_at?: string | null;
          slug: string;
          status?: Database['public']['Enums']['content_status'];
          title: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          created_at?: string;
          description?: string;
          id?: string;
          position?: number;
          published_at?: string | null;
          slug?: string;
          status?: Database['public']['Enums']['content_status'];
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'curriculum_modules_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'curriculum_modules_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'category_summaries';
            referencedColumns: ['id'];
          },
        ];
      };
      dsa_problems: {
        Row: {
          brute_force_approach: string;
          category_id: string;
          created_at: string;
          difficulty: Database['public']['Enums']['difficulty_level'];
          dry_run: string;
          examples: NonNullable<Json>;
          explanation: string;
          id: string;
          optimized_approach: string;
          problem_constraints: string[];
          problem_statement: string;
          published_at: string | null;
          search: unknown;
          slug: string;
          solutions: NonNullable<Json>;
          space_complexity: string;
          status: Database['public']['Enums']['content_status'];
          time_complexity: string;
          title: string;
          topic: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          brute_force_approach?: string;
          category_id: string;
          created_at?: string;
          difficulty: Database['public']['Enums']['difficulty_level'];
          dry_run?: string;
          examples?: NonNullable<Json>;
          explanation?: string;
          id?: string;
          optimized_approach?: string;
          problem_constraints?: string[];
          problem_statement: string;
          published_at?: string | null;
          search?: never;
          slug: string;
          solutions?: NonNullable<Json>;
          space_complexity?: string;
          status?: Database['public']['Enums']['content_status'];
          time_complexity?: string;
          title: string;
          topic: string;
          updated_at?: string;
        };
        Update: {
          brute_force_approach?: string;
          category_id?: string;
          created_at?: string;
          difficulty?: Database['public']['Enums']['difficulty_level'];
          dry_run?: string;
          examples?: NonNullable<Json>;
          explanation?: string;
          id?: string;
          optimized_approach?: string;
          problem_constraints?: string[];
          problem_statement?: string;
          published_at?: string | null;
          search?: never;
          slug?: string;
          solutions?: NonNullable<Json>;
          space_complexity?: string;
          status?: Database['public']['Enums']['content_status'];
          time_complexity?: string;
          title?: string;
          topic?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'dsa_problems_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'dsa_problems_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'category_summaries';
            referencedColumns: ['id'];
          },
        ];
      };
      interview_questions: {
        Row: {
          category_id: string;
          code_example: string | null;
          code_language: string | null;
          created_at: string;
          detailed_explanation: string;
          id: string;
          interview_category: string | null;
          level: Database['public']['Enums']['experience_level'];
          practical_example: string;
          published_at: string | null;
          related_question_ids: string[];
          search: unknown;
          short_answer: string;
          slug: string;
          sources: NonNullable<Json>;
          status: Database['public']['Enums']['content_status'];
          technology: string;
          title: string;
          topic: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          code_example?: string | null;
          code_language?: string | null;
          created_at?: string;
          detailed_explanation?: string;
          id?: string;
          interview_category?: string | null;
          level?: Database['public']['Enums']['experience_level'];
          practical_example?: string;
          published_at?: string | null;
          related_question_ids?: string[];
          search?: never;
          short_answer: string;
          slug: string;
          sources?: NonNullable<Json>;
          status?: Database['public']['Enums']['content_status'];
          technology: string;
          title: string;
          topic: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          code_example?: string | null;
          code_language?: string | null;
          created_at?: string;
          detailed_explanation?: string;
          id?: string;
          interview_category?: string | null;
          level?: Database['public']['Enums']['experience_level'];
          practical_example?: string;
          published_at?: string | null;
          related_question_ids?: string[];
          search?: never;
          short_answer?: string;
          slug?: string;
          sources?: NonNullable<Json>;
          status?: Database['public']['Enums']['content_status'];
          technology?: string;
          title?: string;
          topic?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'interview_questions_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'interview_questions_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'category_summaries';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string;
          id: string;
          role: Database['public']['Enums']['user_role'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          id: string;
          role?: Database['public']['Enums']['user_role'];
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          id?: string;
          role?: Database['public']['Enums']['user_role'];
          updated_at?: string;
        };
        Relationships: [];
      };
      rate_limit_windows: {
        Row: {
          hits: number;
          key: string;
          reset_at: string;
        };
        ComputedFields: never;
        Insert: {
          hits: number;
          key: string;
          reset_at: string;
        };
        Update: {
          hits?: number;
          key?: string;
          reset_at?: string;
        };
        Relationships: [];
      };
      tags: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      article_feedback_summary: {
        Row: {
          article_id: string;
          helpful: number | null;
          incomplete: number | null;
          incorrect: number | null;
          level: number | null;
          not_helpful: number | null;
          other: number | null;
          slug: string;
          title: string;
          unclear: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      category_summaries: {
        Row: {
          article_count: number | null;
          description: string;
          id: string;
          name: string;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Relationships: [];
      };
      popular_articles: {
        Row: {
          article_id: string;
          last_viewed_at: string | null;
          views: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: 'article_views_article_id_fkey';
            columns: ['article_id'];
            isOneToOne: false;
            referencedRelation: 'article_feedback_summary';
            referencedColumns: ['article_id'];
          },
          {
            foreignKeyName: 'article_views_article_id_fkey';
            columns: ['article_id'];
            isOneToOne: false;
            referencedRelation: 'articles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      rate_limit_hit: {
        Args: { p_key: string; p_limit: number; p_window_ms: number };
        Returns: {
          allowed: boolean;
          retry_after_seconds: number;
        }[];
      };
      rate_limit_prune: { Args: Record<PropertyKey, never>; Returns: number };
      save_article: {
        Args: {
          p_category_id: string;
          p_content: string;
          p_cover_image_url: string;
          p_description: string;
          p_difficulty: Database['public']['Enums']['difficulty_level'];
          p_expected_updated_at: string;
          p_id: string;
          p_is_featured: boolean;
          p_reading_time_minutes: number;
          p_seo_description: string;
          p_seo_title: string;
          p_slug: string;
          p_tag_ids: string[];
          p_title: string;
        };
        Returns: string;
      };
      save_curriculum_module: {
        Args: {
          p_article_ids: string[];
          p_category_id: string;
          p_description: string;
          p_expected_updated_at: string;
          p_id: string;
          p_position: number;
          p_slug: string;
          p_title: string;
        };
        Returns: string;
      };
      search_content: {
        Args: {
          p_category?: string;
          p_limit?: number;
          p_offset?: number;
          p_query: string;
          p_tag?: string;
        };
        Returns: {
          category_name: string;
          category_slug: string;
          description: string;
          difficulty: Database['public']['Enums']['difficulty_level'];
          kind: string;
          rank: number;
          slug: string;
          title: string;
          total: number;
        }[];
      };
      search_suggestions: {
        Args: { p_limit?: number; p_query: string };
        Returns: {
          kind: string;
          slug: string;
          title: string;
        }[];
      };
    };
    Enums: {
      content_status: 'draft' | 'published';
      difficulty_level: 'easy' | 'medium' | 'hard';
      experience_level: 'junior' | 'mid' | 'senior';
      user_role: 'reader' | 'admin';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      content_status: ['draft', 'published'],
      difficulty_level: ['easy', 'medium', 'hard'],
      experience_level: ['junior', 'mid', 'senior'],
      user_role: ['reader', 'admin'],
    },
  },
} as const;
