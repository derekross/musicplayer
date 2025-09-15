import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { useNostr } from '@/hooks/useNostr';

// Types based on WavLake API documentation
export interface WavlakeSearchResponse {
  id: string;
  name: string;
  type: 'artist' | 'album' | 'track';
  albumArtUrl?: string;
  artistArtUrl?: string;
  albumId?: string;
  albumTitle?: string;
  artistId?: string;
  artist?: string;
  duration?: number;
}

export interface WavlakeTrackResponse {
  id: string;
  title: string;
  albumTitle: string;
  artist: string;
  artistId: string;
  albumId: string;
  artistArtUrl: string;
  albumArtUrl: string;
  mediaUrl: string;
  duration: number;
  releaseDate: string;
  msatTotal: string;
  artistNpub: string;
  order: number;
}

export interface WavlakeAlbumResponse {
  id: string;
  title: string;
  artist: string;
  artistUrl: string;
  artistArtUrl: string;
  albumArtUrl: string;
  releaseDate: string;
  tracks: WavlakeTrackResponse[];
}

export interface WavlakeArtistResponse {
  id: string;
  name: string;
  bio: string;
  artistArtUrl: string;
  albums: WavlakeAlbumsSummaryResponse[];
}

export interface WavlakeAlbumsSummaryResponse {
  id: string;
  title: string;
  albumArtUrl: string;
  releaseDate: string;
}

export interface WavlakePlaylistResponse {
  userId: string;
  title: string;
  tracks: WavlakeTrackResponse[];
}

export interface WavlakeErrorResponse {
  code: number;
  success: boolean;
  error: string;
}

// Convert WavLake track to our internal Track format
export const wavlakeTrackToTrack = (track: WavlakeTrackResponse) => ({
  id: track.id,
  title: track.title,
  artist: track.artist,
  album: track.albumTitle,
  duration: track.duration,
  coverUrl: track.albumArtUrl,
  audioUrl: track.mediaUrl,
  genre: undefined, // Genre might need to be fetched separately or added later
});

// Base API client
const wavlakeApi = {
  baseUrl: 'https://wavlake.com/api/v1',

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const error = await response.json() as WavlakeErrorResponse;
      throw new Error(error.error || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  },

  // Search content
  async search(term: string): Promise<WavlakeSearchResponse[]> {
    return this.request<WavlakeSearchResponse[]>('/content/search', {
      method: 'GET',
    }).then(data => {
      // Append query parameter
      const url = new URL(`${this.baseUrl}/content/search`);
      url.searchParams.append('term', term);
      return fetch(url.toString()).then(res => res.json());
    });
  },

  // Get rankings
  async getRankings(params: {
    sort: 'sats';
    startDate?: string;
    endDate?: string;
    days?: number;
    genre?: string;
    limit?: number;
  }): Promise<WavlakeTrackResponse[]> {
    const url = new URL(`${this.baseUrl}/content/rankings`);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.append(key, value.toString());
      }
    });
    
    return fetch(url.toString()).then(res => res.json());
  },

  // Get track by ID
  async getTrack(trackId: string): Promise<WavlakeTrackResponse> {
    return this.request<WavlakeTrackResponse>(`/content/track/${trackId}`);
  },

  // Get album by ID
  async getAlbum(albumId: string): Promise<WavlakeAlbumResponse> {
    return this.request<WavlakeAlbumResponse>(`/content/album/${albumId}`);
  },

  // Get artist by ID
  async getArtist(artistId: string): Promise<WavlakeArtistResponse> {
    return this.request<WavlakeArtistResponse>(`/content/artist/${artistId}`);
  },

  // Get playlist by ID
  async getPlaylist(playlistId: string): Promise<WavlakePlaylistResponse> {
    return this.request<WavlakePlaylistResponse>(`/content/playlist/${playlistId}`);
  },

  // Get LNURL for content
  async getLnurl(contentId: string, appId: string): Promise<{ lnurl: string }> {
    const url = new URL(`${this.baseUrl}/lnurl`);
    url.searchParams.append('contentId', contentId);
    url.searchParams.append('appId', appId);
    
    return fetch(url.toString()).then(res => res.json());
  },
};

// React Query hooks
export const useWavlakeSearch = (term: string) => {
  return useQuery({
    queryKey: ['wavlake', 'search', term],
    queryFn: () => wavlakeApi.search(term),
    enabled: !!term && term.length > 2,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useWavlakeRankings = (params: {
  sort: 'sats';
  startDate?: string;
  endDate?: string;
  days?: number;
  genre?: string;
  limit?: number;
}) => {
  return useQuery({
    queryKey: ['wavlake', 'rankings', params],
    queryFn: () => wavlakeApi.getRankings(params),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

export const useWavlakeTrack = (trackId: string) => {
  return useQuery({
    queryKey: ['wavlake', 'track', trackId],
    queryFn: () => wavlakeApi.getTrack(trackId),
    enabled: !!trackId,
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
};

export const useWavlakeAlbum = (albumId: string) => {
  return useQuery({
    queryKey: ['wavlake', 'album', albumId],
    queryFn: () => wavlakeApi.getAlbum(albumId),
    enabled: !!albumId,
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
};

export const useWavlakeArtist = (artistId: string) => {
  return useQuery({
    queryKey: ['wavlake', 'artist', artistId],
    queryFn: () => wavlakeApi.getArtist(artistId),
    enabled: !!artistId,
    staleTime: 60 * 60 * 1000, // 1 hour
  });
};

export const useWavlakePlaylist = (playlistId: string) => {
  return useQuery({
    queryKey: ['wavlake', 'playlist', playlistId],
    queryFn: () => wavlakeApi.getPlaylist(playlistId),
    enabled: !!playlistId,
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
};

// Hook for getting trending tracks (using rankings)
export const useWavlakeTrending = (genre?: string, limit: number = 20) => {
  return useWavlakeRankings({
    sort: 'sats',
    days: 7, // Last 7 days
    genre,
    limit,
  });
};

// Hook for getting top tracks (using rankings)
export const useWavlakeTopTracks = (genre?: string, limit: number = 50) => {
  return useWavlakeRankings({
    sort: 'sats',
    days: 30, // Last 30 days
    genre,
    limit,
  });
};

// Hook for discover weekly (using rankings with recent data)
export const useWavlakeDiscoverWeekly = (limit: number = 30) => {
  return useWavlakeRankings({
    sort: 'sats',
    days: 3, // Last 3 days for fresh content
    limit,
  });
};

// Hook for getting LNURL for zapping
export const useWavlakeLnurl = (contentId: string, appId: string) => {
  return useQuery({
    queryKey: ['wavlake', 'lnurl', contentId, appId],
    queryFn: () => wavlakeApi.getLnurl(contentId, appId),
    enabled: !!contentId && !!appId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Custom hook for getting featured playlists (we'll use some predefined playlist IDs or create logic)
export const useWavlakeFeaturedPlaylists = () => {
  // These would be actual playlist IDs from WavLake
  const featuredPlaylistIds = [
    'discover-weekly',
    'trending-now',
    'new-releases',
    'staff-picks'
  ];

  return useQuery({
    queryKey: ['wavlake', 'featured-playlists'],
    queryFn: async () => {
      const playlists = await Promise.all(
        featuredPlaylistIds.map(id => wavlakeApi.getPlaylist(id).catch(() => null))
      );
      return playlists.filter(Boolean) as WavlakePlaylistResponse[];
    },
    staleTime: 60 * 60 * 1000, // 1 hour
  });
};

// Hook for getting new releases (using recent rankings)
export const useWavlakeNewReleases = (limit: number = 20) => {
  return useWavlakeRankings({
    sort: 'sats',
    days: 1, // Last 24 hours
    limit,
  });
};

// Hook for getting genre-based recommendations
export const useWavlakeGenreRecommendations = (genre: string, limit: number = 20) => {
  return useWavlakeRankings({
    sort: 'sats',
    days: 14, // Last 2 weeks
    genre,
    limit,
  });
};

export default wavlakeApi;