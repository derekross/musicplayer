import { useState } from 'react';
import { useWavlakeSearch } from '@/hooks/useWavlake';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { wavlakeTrackToTrack } from '@/hooks/useWavlake';
import { Track } from '@/pages/Index';

interface WavlakeSearchProps {
  onTrackSelect: (track: Track) => void;
  currentTrack?: Track | null;
}

export function WavlakeSearch({ onTrackSelect, currentTrack }: WavlakeSearchProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showResults, setShowResults] = useState(false);

  const { data: searchResults, isLoading, error } = useWavlakeSearch(searchTerm);

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    setShowResults(term.length > 2);
  };

  const handleTrackClick = (searchResult: any) => {
    if (searchResult.type === 'track') {
      const track = wavlakeTrackToTrack(searchResult as any);
      onTrackSelect(track);
      setShowResults(false);
      setSearchTerm('');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'artist':
        return '🎤';
      case 'album':
        return '💿';
      case 'track':
        return '🎵';
      default:
        return '📀';
    }
  };

  return (
    <div className="relative w-full">
      <input
        type="text"
        placeholder="Search tracks, artists, albums..."
        value={searchTerm}
        onChange={(e) => handleSearch(e.target.value)}
        onFocus={() => setShowResults(searchTerm.length > 2)}
        onBlur={() => setTimeout(() => setShowResults(false), 200)}
        className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
      />

      {showResults && (
        <Card className="absolute top-full mt-2 w-full z-50 bg-gray-800 border-gray-700 shadow-xl max-h-96 overflow-y-auto">
          <CardContent className="p-0">
            {isLoading && (
              <div className="p-4 space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center space-x-3">
                    <Skeleton className="h-10 w-10 rounded" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div className="p-4 text-red-400 text-center">
                <p>Error searching. Please try again.</p>
              </div>
            )}

            {!isLoading && !error && searchResults && searchResults.length === 0 && searchTerm.length > 2 && (
              <div className="p-4 text-gray-400 text-center">
                <p>No results found for "{searchTerm}"</p>
              </div>
            )}

            {!isLoading && !error && searchResults && searchResults.length > 0 && (
              <div className="divide-y divide-gray-700">
                {searchResults.map((result) => (
                  <div
                    key={result.id}
                    className={`p-3 hover:bg-gray-700 cursor-pointer transition-colors ${
                      currentTrack?.id === result.id ? 'bg-gray-700' : ''
                    }`}
                    onClick={() => handleTrackClick(result)}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="text-lg">
                        {getTypeIcon(result.type)}
                      </div>
                      <Avatar className="h-10 w-10 flex-shrink-0">
                        <AvatarImage 
                          src={result.albumArtUrl || result.artistArtUrl} 
                          alt={result.name} 
                        />
                        <AvatarFallback>
                          {result.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium truncate">{result.name}</h3>
                        <div className="flex items-center space-x-2 text-sm text-gray-400">
                          <span className="capitalize">{result.type}</span>
                          {result.artist && (
                            <>
                              <span>•</span>
                              <span>{result.artist}</span>
                            </>
                          )}
                          {result.albumTitle && (
                            <>
                              <span>•</span>
                              <span className="truncate">{result.albumTitle}</span>
                            </>
                          )}
                          {result.duration && (
                            <>
                              <span>•</span>
                              <span>{formatTime(result.duration)}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs capitalize">
                        {result.type}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}