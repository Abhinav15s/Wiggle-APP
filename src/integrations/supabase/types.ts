export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      entities: {
        Row: {
          aliases: string[];
          arena: string;
          created_at: string;
          description: string | null;
          id: string;
          image_url: string | null;
          is_active: boolean;
          name: string;
          slug: string;
          tags: string[];
          type: string;
          wikipedia_article: string | null;
        };
        ComputedFields: never;
        Insert: {
          aliases?: string[];
          arena?: string;
          created_at?: string;
          description?: string | null;
          id: string;
          image_url?: string | null;
          is_active?: boolean;
          name: string;
          slug: string;
          tags?: string[];
          type?: string;
          wikipedia_article?: string | null;
        };
        Update: {
          aliases?: string[];
          arena?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          name?: string;
          slug?: string;
          tags?: string[];
          type?: string;
          wikipedia_article?: string | null;
        };
        Relationships: [];
      };
      entity_watchlists: {
        Row: {
          created_at: string | null;
          entity_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          entity_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          entity_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "entity_watchlists_entity_id_fkey";
            columns: ["entity_id"];
            isOneToOne: false;
            referencedRelation: "entities";
            referencedColumns: ["id"];
          },
        ];
      };
      attention_topics: {
        Row: {
          created_at: string | null;
          display_name: string;
          id: string;
          listed_at: string | null;
          proposed_by: string | null;
          slug: string;
          status: string | null;
          status_reason: string | null;
          verification: Json | null;
          wiki_article: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          display_name: string;
          id?: string;
          listed_at?: string | null;
          proposed_by?: string | null;
          slug: string;
          status?: string | null;
          status_reason?: string | null;
          verification?: Json | null;
          wiki_article: string;
        };
        Update: {
          created_at?: string | null;
          display_name?: string;
          id?: string;
          listed_at?: string | null;
          proposed_by?: string | null;
          slug?: string;
          status?: string | null;
          status_reason?: string | null;
          verification?: Json | null;
          wiki_article?: string;
        };
        Relationships: [];
      };
      broadcast_feed: {
        Row: {
          category: string;
          classification: string | null;
          content: string | null;
          created_at: string;
          embedding: string | null;
          gist: NonNullable<Json>;
          grounding_links: Json | null;
          headline: string;
          id: string;
          image_url: string | null;
          implied_confidence: number | null;
          implied_direction: string | null;
          published_at: string;
          source: string;
          sources: Json | null;
          take: string;
          timestamp: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          classification?: string | null;
          content?: string | null;
          created_at?: string;
          embedding?: string | null;
          gist?: NonNullable<Json>;
          grounding_links?: Json | null;
          headline: string;
          id: string;
          image_url?: string | null;
          implied_confidence?: number | null;
          implied_direction?: string | null;
          published_at?: string;
          source: string;
          sources?: Json | null;
          take?: string;
          timestamp?: string;
        };
        Update: {
          category?: string;
          classification?: string | null;
          content?: string | null;
          created_at?: string;
          embedding?: string | null;
          gist?: NonNullable<Json>;
          grounding_links?: Json | null;
          headline?: string;
          id?: string;
          image_url?: string | null;
          implied_confidence?: number | null;
          implied_direction?: string | null;
          published_at?: string;
          source?: string;
          sources?: Json | null;
          take?: string;
          timestamp?: string;
        };
        Relationships: [];
      };
      forecaster_scores: {
        Row: {
          avatar_url: string | null;
          brier_score: number | null;
          calibration_buckets: Json | null;
          display_name: string | null;
          domain_scores: Json | null;
          rank: number | null;
          relative_score: number | null;
          resolved_forecasts: number | null;
          signal_influence: number | null;
          tier: string | null;
          total_forecasts: number | null;
          updated_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          brier_score?: number | null;
          calibration_buckets?: Json | null;
          display_name?: string | null;
          domain_scores?: Json | null;
          rank?: number | null;
          relative_score?: number | null;
          resolved_forecasts?: number | null;
          signal_influence?: number | null;
          tier?: string | null;
          total_forecasts?: number | null;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          avatar_url?: string | null;
          brier_score?: number | null;
          calibration_buckets?: Json | null;
          display_name?: string | null;
          domain_scores?: Json | null;
          rank?: number | null;
          relative_score?: number | null;
          resolved_forecasts?: number | null;
          signal_influence?: number | null;
          tier?: string | null;
          total_forecasts?: number | null;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      forecasting_aggregates: {
        Row: {
          community_mean: number | null;
          community_median: number | null;
          density_points: Json | null;
          forecaster_count: number | null;
          last_calculated_at: string | null;
          question_id: string;
          timeline: Json | null;
        };
        ComputedFields: never;
        Insert: {
          community_mean?: number | null;
          community_median?: number | null;
          density_points?: Json | null;
          forecaster_count?: number | null;
          last_calculated_at?: string | null;
          question_id: string;
          timeline?: Json | null;
        };
        Update: {
          community_mean?: number | null;
          community_median?: number | null;
          density_points?: Json | null;
          forecaster_count?: number | null;
          last_calculated_at?: string | null;
          question_id?: string;
          timeline?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "forecasting_aggregates_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: true;
            referencedRelation: "forecasting_questions";
            referencedColumns: ["id"];
          },
        ];
      };
      forecasting_predictions: {
        Row: {
          created_at: string | null;
          id: string;
          prediction_value: NonNullable<Json>;
          question_id: string;
          rationale: string | null;
          updated_at: string | null;
          upvotes: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          id?: string;
          prediction_value: NonNullable<Json>;
          question_id: string;
          rationale?: string | null;
          updated_at?: string | null;
          upvotes?: number | null;
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          prediction_value?: NonNullable<Json>;
          question_id?: string;
          rationale?: string | null;
          updated_at?: string | null;
          upvotes?: number | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "forecasting_predictions_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "forecasting_questions";
            referencedColumns: ["id"];
          },
        ];
      };
      forecasting_questions: {
        Row: {
          category: string;
          close_date: string;
          created_at: string | null;
          description: string | null;
          fine_print: string | null;
          id: string;
          is_logarithmic: boolean | null;
          linked_article_id: string | null;
          open_date: string | null;
          options: Json | null;
          question_type: string;
          range_max: number | null;
          range_min: number | null;
          range_step: number | null;
          range_unit: string | null;
          resolution_criteria: string | null;
          resolution_date: string;
          resolution_source_url: string | null;
          resolution_value: Json | null;
          resolved_at: string | null;
          resolved_by: string | null;
          slug: string | null;
          status: string | null;
          title: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          close_date: string;
          created_at?: string | null;
          description?: string | null;
          fine_print?: string | null;
          id?: string;
          is_logarithmic?: boolean | null;
          linked_article_id?: string | null;
          open_date?: string | null;
          options?: Json | null;
          question_type: string;
          range_max?: number | null;
          range_min?: number | null;
          range_step?: number | null;
          range_unit?: string | null;
          resolution_criteria?: string | null;
          resolution_date: string;
          resolution_source_url?: string | null;
          resolution_value?: Json | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          slug?: string | null;
          status?: string | null;
          title: string;
          updated_at?: string | null;
        };
        Update: {
          category?: string;
          close_date?: string;
          created_at?: string | null;
          description?: string | null;
          fine_print?: string | null;
          id?: string;
          is_logarithmic?: boolean | null;
          linked_article_id?: string | null;
          open_date?: string | null;
          options?: Json | null;
          question_type?: string;
          range_max?: number | null;
          range_min?: number | null;
          range_step?: number | null;
          range_unit?: string | null;
          resolution_criteria?: string | null;
          resolution_date?: string;
          resolution_source_url?: string | null;
          resolution_value?: Json | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          slug?: string | null;
          status?: string | null;
          title?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "forecasting_questions_linked_article_id_fkey";
            columns: ["linked_article_id"];
            isOneToOne: false;
            referencedRelation: "broadcast_feed";
            referencedColumns: ["id"];
          },
        ];
      };
      legacy_user_identities: {
        Row: {
          email: string;
          linked_at: string | null;
          mapped_user_id: string | null;
          original_user_id: string;
          profile: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          email: string;
          linked_at?: string | null;
          mapped_user_id?: string | null;
          original_user_id: string;
          profile?: NonNullable<Json>;
        };
        Update: {
          email?: string;
          linked_at?: string | null;
          mapped_user_id?: string | null;
          original_user_id?: string;
          profile?: NonNullable<Json>;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar: string | null;
          created_at: string | null;
          email: string;
          id: string;
          is_subscribed: boolean;
          name: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar?: string | null;
          created_at?: string | null;
          email: string;
          id: string;
          is_subscribed?: boolean;
          name?: string | null;
          updated_at?: string | null;
        };
        Update: {
          avatar?: string | null;
          created_at?: string | null;
          email?: string;
          id?: string;
          is_subscribed?: boolean;
          name?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          auth: string;
          created_at: string | null;
          endpoint: string;
          id: string;
          p256dh: string;
          user_agent: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          auth: string;
          created_at?: string | null;
          endpoint: string;
          id?: string;
          p256dh: string;
          user_agent?: string | null;
          user_id: string;
        };
        Update: {
          auth?: string;
          created_at?: string | null;
          endpoint?: string;
          id?: string;
          p256dh?: string;
          user_agent?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      saved_articles: {
        Row: {
          article_id: string;
          category: string;
          classification: string | null;
          content: string | null;
          gist: NonNullable<Json>;
          headline: string;
          id: string;
          image_url: string | null;
          published_at: string | null;
          saved_at: string | null;
          source: string;
          take: string | null;
          timestamp: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          category: string;
          classification?: string | null;
          content?: string | null;
          gist?: NonNullable<Json>;
          headline: string;
          id?: string;
          image_url?: string | null;
          published_at?: string | null;
          saved_at?: string | null;
          source: string;
          take?: string | null;
          timestamp?: string;
          user_id: string;
        };
        Update: {
          article_id?: string;
          category?: string;
          classification?: string | null;
          content?: string | null;
          gist?: NonNullable<Json>;
          headline?: string;
          id?: string;
          image_url?: string | null;
          published_at?: string | null;
          saved_at?: string | null;
          source?: string;
          take?: string | null;
          timestamp?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      signal_complaints: {
        Row: {
          complainant_email: string;
          complainant_jurisdiction: string | null;
          complainant_name: string;
          complaint_type: string | null;
          created_at: string | null;
          deadline_48h: string;
          defamatory_words: string;
          id: string;
          poster_response_deadline: string | null;
          received_at: string | null;
          requested_action: string | null;
          resolution_notes: string | null;
          signal_id: string | null;
          status: string | null;
          updated_at: string | null;
          user_id: string | null;
          why_defamatory: string;
        };
        ComputedFields: never;
        Insert: {
          complainant_email: string;
          complainant_jurisdiction?: string | null;
          complainant_name: string;
          complaint_type?: string | null;
          created_at?: string | null;
          deadline_48h: string;
          defamatory_words: string;
          id: string;
          poster_response_deadline?: string | null;
          received_at?: string | null;
          requested_action?: string | null;
          resolution_notes?: string | null;
          signal_id?: string | null;
          status?: string | null;
          updated_at?: string | null;
          user_id?: string | null;
          why_defamatory: string;
        };
        Update: {
          complainant_email?: string;
          complainant_jurisdiction?: string | null;
          complainant_name?: string;
          complaint_type?: string | null;
          created_at?: string | null;
          deadline_48h?: string;
          defamatory_words?: string;
          id?: string;
          poster_response_deadline?: string | null;
          received_at?: string | null;
          requested_action?: string | null;
          resolution_notes?: string | null;
          signal_id?: string | null;
          status?: string | null;
          updated_at?: string | null;
          user_id?: string | null;
          why_defamatory?: string;
        };
        Relationships: [
          {
            foreignKeyName: "signal_complaints_signal_id_fkey";
            columns: ["signal_id"];
            isOneToOne: false;
            referencedRelation: "signals";
            referencedColumns: ["id"];
          },
        ];
      };
      signal_directional_calls: {
        Row: {
          created_at: string;
          direction: string;
          signal_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          direction: string;
          signal_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          direction?: string;
          signal_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "signal_directional_calls_signal_id_fkey";
            columns: ["signal_id"];
            isOneToOne: false;
            referencedRelation: "signals";
            referencedColumns: ["id"];
          },
        ];
      };
      signal_divergence: {
        Row: {
          article_id: string;
          computed_at: string | null;
          divergence_score: number | null;
          implied_confidence: number | null;
          implied_direction: string | null;
          market_probability_at_match: number | null;
          matched_market_id: string | null;
          matched_market_source: string | null;
          resolved_at: string | null;
          resolved_outcome: string | null;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          computed_at?: string | null;
          divergence_score?: number | null;
          implied_confidence?: number | null;
          implied_direction?: string | null;
          market_probability_at_match?: number | null;
          matched_market_id?: string | null;
          matched_market_source?: string | null;
          resolved_at?: string | null;
          resolved_outcome?: string | null;
        };
        Update: {
          article_id?: string;
          computed_at?: string | null;
          divergence_score?: number | null;
          implied_confidence?: number | null;
          implied_direction?: string | null;
          market_probability_at_match?: number | null;
          matched_market_id?: string | null;
          matched_market_source?: string | null;
          resolved_at?: string | null;
          resolved_outcome?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "signal_divergence_article_id_fkey";
            columns: ["article_id"];
            isOneToOne: true;
            referencedRelation: "broadcast_feed";
            referencedColumns: ["id"];
          },
        ];
      };
      hive_snapshots: {
        Row: {
          delta_7d: number;
          history: Json;
          hive: number;
          id: string;
          pillars: Json;
          rank: number | null;
          rank_arena: number | null;
          rank_overall: number | null;
          share_arena: number | null;
          share_overall: number | null;
          share_pct: number | null;
          snapshot_at: string;
          snapshot_date: string;
          tier: string;
          topic_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          delta_7d?: number;
          history?: Json;
          hive: number;
          id?: string;
          pillars?: Json;
          rank?: number | null;
          rank_arena?: number | null;
          rank_overall?: number | null;
          share_arena?: number | null;
          share_overall?: number | null;
          share_pct?: number | null;
          snapshot_at?: string;
          snapshot_date?: string;
          tier: string;
          topic_id: string;
          updated_at?: string;
        };
        Update: {
          delta_7d?: number;
          history?: Json;
          hive?: number;
          id?: string;
          pillars?: Json;
          rank?: number | null;
          rank_arena?: number | null;
          rank_overall?: number | null;
          share_arena?: number | null;
          share_overall?: number | null;
          share_pct?: number | null;
          snapshot_at?: string;
          snapshot_date?: string;
          tier?: string;
          topic_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      signal_evidence: {
        Row: {
          category: string | null;
          claim: string;
          created_at: string;
          evidence_type: string | null;
          excerpt: string | null;
          id: string;
          metadata: Json | null;
          ratings_count: number;
          relevance_avg: number | null;
          signal_id: string;
          source: string | null;
          source_url: string;
          stance: string | null;
          title: string | null;
          upvotes: number | null;
          user_id: string | null;
          verifiability_avg: number | null;
        };
        ComputedFields: never;
        Insert: {
          category?: string | null;
          claim: string;
          created_at?: string;
          evidence_type?: string | null;
          excerpt?: string | null;
          id?: string;
          metadata?: Json | null;
          ratings_count?: number;
          relevance_avg?: number | null;
          signal_id: string;
          source?: string | null;
          source_url: string;
          stance?: string | null;
          title?: string | null;
          upvotes?: number | null;
          user_id?: string | null;
          verifiability_avg?: number | null;
        };
        Update: {
          category?: string | null;
          claim?: string;
          created_at?: string;
          evidence_type?: string | null;
          excerpt?: string | null;
          id?: string;
          metadata?: Json | null;
          ratings_count?: number;
          relevance_avg?: number | null;
          signal_id?: string;
          source?: string | null;
          source_url?: string;
          stance?: string | null;
          title?: string | null;
          upvotes?: number | null;
          user_id?: string | null;
          verifiability_avg?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "signal_evidence_signal_id_fkey";
            columns: ["signal_id"];
            isOneToOne: false;
            referencedRelation: "signals";
            referencedColumns: ["id"];
          },
        ];
      };
      signal_evidence_ratings: {
        Row: {
          badge: string | null;
          created_at: string;
          evidence_id: string;
          id: string;
          relevance: number;
          updated_at: string;
          user_id: string;
          user_stance: string | null;
          verifiability: number;
          vote: string | null;
        };
        ComputedFields: never;
        Insert: {
          badge?: string | null;
          created_at?: string;
          evidence_id: string;
          id?: string;
          relevance: number;
          updated_at?: string;
          user_id: string;
          user_stance?: string | null;
          verifiability: number;
          vote?: string | null;
        };
        Update: {
          badge?: string | null;
          created_at?: string;
          evidence_id?: string;
          id?: string;
          relevance?: number;
          updated_at?: string;
          user_id?: string;
          user_stance?: string | null;
          verifiability?: number;
          vote?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "signal_evidence_ratings_evidence_id_fkey";
            columns: ["evidence_id"];
            isOneToOne: false;
            referencedRelation: "signal_evidence";
            referencedColumns: ["id"];
          },
        ];
      };
      signal_forecasts: {
        Row: {
          call_direction: string;
          created_at: string;
          id: string;
          rationale: string | null;
          signal_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          call_direction?: string;
          created_at?: string;
          id?: string;
          rationale?: string | null;
          signal_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          call_direction?: string;
          created_at?: string;
          id?: string;
          rationale?: string | null;
          signal_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "signal_forecasts_signal_id_fkey";
            columns: ["signal_id"];
            isOneToOne: false;
            referencedRelation: "signals";
            referencedColumns: ["id"];
          },
        ];
      };
      signal_snapshots: {
        Row: {
          captured_at: string;
          id: string;
          raw_response: Json | null;
          signal_id: string;
          source_api: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          captured_at?: string;
          id?: string;
          raw_response?: Json | null;
          signal_id: string;
          source_api: string;
          value: number;
        };
        Update: {
          captured_at?: string;
          id?: string;
          raw_response?: Json | null;
          signal_id?: string;
          source_api?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "signal_snapshots_signal_id_fkey";
            columns: ["signal_id"];
            isOneToOne: false;
            referencedRelation: "signals";
            referencedColumns: ["id"];
          },
        ];
      };
      signal_watchlists: {
        Row: {
          created_at: string | null;
          signal_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          signal_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          signal_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "signal_watchlists_signal_id_fkey";
            columns: ["signal_id"];
            isOneToOne: false;
            referencedRelation: "signals";
            referencedColumns: ["id"];
          },
        ];
      };
      signals: {
        Row: {
          change_24h_pct: number | null;
          checkable_milestone: string | null;
          closes_at: string;
          created_at: string;
          current_value: number | null;
          current_value_updated_at: string | null;
          description: string;
          domain: string;
          forecast_horizon_days: number;
          id: string;
          linked_article_id: string | null;
          metadata: NonNullable<Json>;
          movement_explanation: string | null;
          observable_source: string;
          observable_ticker: string;
          observable_unit: string | null;
          resolution_authority: Json | null;
          resolution_value: number | null;
          resolved_at: string | null;
          resolves_at: string;
          slug: string;
          source_claim: Json | null;
          status: string;
          title: string;
          topic_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          change_24h_pct?: number | null;
          checkable_milestone?: string | null;
          closes_at: string;
          created_at?: string;
          current_value?: number | null;
          current_value_updated_at?: string | null;
          description?: string;
          domain: string;
          forecast_horizon_days?: number;
          id?: string;
          linked_article_id?: string | null;
          metadata?: NonNullable<Json>;
          movement_explanation?: string | null;
          observable_source: string;
          observable_ticker: string;
          observable_unit?: string | null;
          resolution_authority?: Json | null;
          resolution_value?: number | null;
          resolved_at?: string | null;
          resolves_at: string;
          slug: string;
          source_claim?: Json | null;
          status?: string;
          title: string;
          topic_id?: string | null;
        };
        Update: {
          change_24h_pct?: number | null;
          checkable_milestone?: string | null;
          closes_at?: string;
          created_at?: string;
          current_value?: number | null;
          current_value_updated_at?: string | null;
          description?: string;
          domain?: string;
          forecast_horizon_days?: number;
          id?: string;
          linked_article_id?: string | null;
          metadata?: NonNullable<Json>;
          movement_explanation?: string | null;
          observable_source?: string;
          observable_ticker?: string;
          observable_unit?: string | null;
          resolution_authority?: Json | null;
          resolution_value?: number | null;
          resolved_at?: string | null;
          resolves_at?: string;
          slug?: string;
          source_claim?: Json | null;
          status?: string;
          title?: string;
          topic_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "signals_linked_article_id_fkey";
            columns: ["linked_article_id"];
            isOneToOne: false;
            referencedRelation: "broadcast_feed";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "signals_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "attention_topics";
            referencedColumns: ["id"];
          },
        ];
      };
      source_catalogue_imports: {
        Row: {
          imported_at: string | null;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          imported_at?: string | null;
          name: string;
        };
        Update: {
          imported_at?: string | null;
          name?: string;
        };
        Relationships: [];
      };
      topic_follows: {
        Row: {
          created_at: string | null;
          embedding: string;
          id: string;
          label: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          embedding: string;
          id?: string;
          label: string;
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          embedding?: string;
          id?: string;
          label?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_engagement_events: {
        Row: {
          article_embedding: string | null;
          created_at: string | null;
          event_type: string;
          event_weight: number | null;
          id: string;
          story_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          article_embedding?: string | null;
          created_at?: string | null;
          event_type: string;
          event_weight?: number | null;
          id?: string;
          story_id?: string | null;
          user_id: string;
        };
        Update: {
          article_embedding?: string | null;
          created_at?: string | null;
          event_type?: string;
          event_weight?: number | null;
          id?: string;
          story_id?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      user_entitlements: {
        Row: {
          is_subscribed: boolean;
          updated_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          is_subscribed?: boolean;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          is_subscribed?: boolean;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      user_profiles: {
        Row: {
          id: string;
          preference_vector: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          id: string;
          preference_vector?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          preference_vector?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      waitlist: {
        Row: {
          created_at: string | null;
          email: string;
          id: string;
          source: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          email: string;
          id?: string;
          source?: string | null;
        };
        Update: {
          created_at?: string | null;
          email?: string;
          id?: string;
          source?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      signal_community_aggregates: {
        Row: {
          forecaster_count: number | null;
          last_forecast_at: string | null;
          no_count: number | null;
          signal_id: string | null;
          yes_count: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "signal_forecasts_signal_id_fkey";
            columns: ["signal_id"];
            isOneToOne: false;
            referencedRelation: "signals";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      get_waitlist_count: { Args: Record<PropertyKey, never>; Returns: number };
      match_articles: {
        Args: {
          match_count: number;
          match_threshold: number;
          query_embedding: string;
        };
        Returns: {
          category: string;
          classification: string;
          content: string;
          gist: Json;
          headline: string;
          id: string;
          image_url: string;
          published_at: string;
          similarity: number;
          source: string;
          take: string;
          timestamp: string;
        }[];
      };
      signal_directional_totals: {
        Args: Record<PropertyKey, never>;
        Returns: {
          overhyped: number;
          signal_id: string;
          underestimated: number;
        }[];
      };
      update_preference_vector: {
        Args: {
          p_embedding?: string;
          p_event_type?: string;
          p_story_id?: string;
          p_weight?: number;
        };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
