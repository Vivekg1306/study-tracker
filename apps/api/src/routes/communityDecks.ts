import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase.js';
import { AppError } from '../middleware/errorHandler.js';

export const communityDecksRouter = Router();

// Get all published community decks
communityDecksRouter.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { 
      search, 
      category, 
      difficulty, 
      sortBy = 'downloads_count',
      limit = 20, 
      offset = 0 
    } = req.query;
    
    let query = supabase
      .from('community_decks')
      .select('*')
      .eq('is_published', true);

    if (search) {
      query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
    }

    if (category) {
      query = query.eq('category', category);
    }

    if (difficulty) {
      query = query.eq('difficulty', difficulty);
    }

    // Sorting
    if (sortBy === 'downloads_count') {
      query = query.order('downloads_count', { ascending: false });
    } else if (sortBy === 'average_rating') {
      query = query.order('average_rating', { ascending: false });
    } else if (sortBy === 'created_at') {
      query = query.order('created_at', { ascending: false });
    } else if (sortBy === 'likes_count') {
      query = query.order('likes_count', { ascending: false });
    }

    query = query.range(Number(offset), Number(offset) + Number(limit) - 1);

    const { data, error } = await query;
    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

// Get featured decks
communityDecksRouter.get('/featured', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('community_decks')
      .select('*')
      .eq('is_published', true)
      .eq('is_featured', true)
      .order('downloads_count', { ascending: false })
      .limit(10);

    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

// Get categories
communityDecksRouter.get('/categories', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('community_decks')
      .select('category')
      .eq('is_published', true)
      .not('category', 'is', null);

    if (error) throw new AppError(error.message, 400);

    const categories = [...new Set(data?.map(d => d.category))].filter(Boolean);
    res.json(categories);
  } catch (error) {
    throw error;
  }
});

// Get user's created decks
communityDecksRouter.get('/my', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('community_decks')
      .select('*')
      .eq('creator_id', req.userId)
      .order('created_at', { ascending: false });

    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

// Get user's downloaded decks
communityDecksRouter.get('/downloaded', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('deck_downloads')
      .select(`
        downloaded_at,
        deck:community_decks(*)
      `)
      .eq('user_id', req.userId)
      .order('downloaded_at', { ascending: false });

    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

// Get deck details
communityDecksRouter.get('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data: deck, error } = await supabase
      .from('community_decks')
      .select(`
        *,
        cards:community_deck_cards(*)
      `)
      .eq('id', req.params.id)
      .single();

    if (error) throw new AppError('Deck not found', 404);

    // Check if user has downloaded/liked this deck
    const [{ data: downloaded }, { data: liked }] = await Promise.all([
      supabase
        .from('deck_downloads')
        .select('id')
        .eq('deck_id', req.params.id)
        .eq('user_id', req.userId)
        .single(),
      supabase
        .from('deck_likes')
        .select('id')
        .eq('deck_id', req.params.id)
        .eq('user_id', req.userId)
        .single(),
    ]);

    res.json({
      ...deck,
      isDownloaded: !!downloaded,
      isLiked: !!liked,
    });
  } catch (error) {
    throw error;
  }
});

// Create a new deck
communityDecksRouter.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, category, tags, difficulty, cards } = req.body;
    
    // Create deck
    const { data: deck, error: deckError } = await supabase
      .from('community_decks')
      .insert({
        creator_id: req.userId,
        title,
        description,
        category,
        tags: tags || [],
        difficulty: difficulty || 'intermediate',
        cards_count: cards?.length || 0,
      })
      .select()
      .single();

    if (deckError) throw new AppError(deckError.message, 400);

    // Add cards if provided
    if (cards && cards.length > 0) {
      const cardsWithDeckId = cards.map((card: any, index: number) => ({
        deck_id: deck.id,
        front_content: card.front,
        back_content: card.back,
        hint: card.hint,
        explanation: card.explanation,
        order_index: index,
      }));

      const { error: cardsError } = await supabase
        .from('community_deck_cards')
        .insert(cardsWithDeckId);

      if (cardsError) throw new AppError(cardsError.message, 400);
    }

    res.status(201).json(deck);
  } catch (error) {
    throw error;
  }
});

// Update deck
communityDecksRouter.put('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    // Verify ownership
    const { data: existing } = await supabase
      .from('community_decks')
      .select('creator_id')
      .eq('id', req.params.id)
      .single();

    if (!existing || existing.creator_id !== req.userId) {
      throw new AppError('Not authorized', 403);
    }

    const { data, error } = await supabase
      .from('community_decks')
      .update({
        ...req.body,
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    res.json(data);
  } catch (error) {
    throw error;
  }
});

// Publish/unpublish deck
communityDecksRouter.patch('/:id/publish', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { isPublished } = req.body;
    
    // Verify ownership
    const { data: existing } = await supabase
      .from('community_decks')
      .select('creator_id')
      .eq('id', req.params.id)
      .single();

    if (!existing || existing.creator_id !== req.userId) {
      throw new AppError('Not authorized', 403);
    }

    const { data, error } = await supabase
      .from('community_decks')
      .update({ is_published: isPublished })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    res.json(data);
  } catch (error) {
    throw error;
  }
});

// Add card to deck
communityDecksRouter.post('/:id/cards', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { front, back, hint, explanation } = req.body;
    
    // Verify ownership
    const { data: deck } = await supabase
      .from('community_decks')
      .select('creator_id')
      .eq('id', req.params.id)
      .single();

    if (!deck || deck.creator_id !== req.userId) {
      throw new AppError('Not authorized', 403);
    }

    // Get max order index
    const { data: maxOrder } = await supabase
      .from('community_deck_cards')
      .select('order_index')
      .eq('deck_id', req.params.id)
      .order('order_index', { ascending: false })
      .limit(1)
      .single();

    const { data, error } = await supabase
      .from('community_deck_cards')
      .insert({
        deck_id: req.params.id,
        front_content: front,
        back_content: back,
        hint,
        explanation,
        order_index: (maxOrder?.order_index || 0) + 1,
      })
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    res.status(201).json(data);
  } catch (error) {
    throw error;
  }
});

// Download deck (add to user's library)
communityDecksRouter.post('/:id/download', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('deck_downloads')
      .insert({
        deck_id: req.params.id,
        user_id: req.userId,
      })
      .select()
      .single();

    if (error && error.code !== '23505') throw new AppError(error.message, 400);

    res.status(201).json({ downloaded: true });
  } catch (error) {
    throw error;
  }
});

// Like deck
communityDecksRouter.post('/:id/like', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('deck_likes')
      .insert({
        deck_id: req.params.id,
        user_id: req.userId,
      })
      .select()
      .single();

    if (error && error.code !== '23505') throw new AppError(error.message, 400);

    res.status(201).json({ liked: true });
  } catch (error) {
    throw error;
  }
});

// Unlike deck
communityDecksRouter.delete('/:id/like', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    await supabase
      .from('deck_likes')
      .delete()
      .eq('deck_id', req.params.id)
      .eq('user_id', req.userId);

    res.json({ liked: false });
  } catch (error) {
    throw error;
  }
});

// Add review
communityDecksRouter.post('/:id/reviews', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { rating, reviewText } = req.body;
    
    const { data, error } = await supabase
      .from('deck_reviews')
      .upsert({
        deck_id: req.params.id,
        user_id: req.userId,
        rating,
        review_text: reviewText,
      }, { onConflict: 'deck_id,user_id' })
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    res.json(data);
  } catch (error) {
    throw error;
  }
});

// Get reviews
communityDecksRouter.get('/:id/reviews', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('deck_reviews')
      .select('*')
      .eq('deck_id', req.params.id)
      .order('created_at', { ascending: false });

    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

export default communityDecksRouter;







