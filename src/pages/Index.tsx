import { useState, useEffect, useRef } from 'react';
import { useSeoMeta } from '@unhead/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Play, Pause, SkipBack, SkipForward, Volume2, Heart, Shuffle, Repeat, Search } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { useWavlakeDiscoverWeekly, useWavlakeTrending, useWavlakeTopTracks, wavlakeTrackToTrack } from '@/hooks/useWavlake';
import { WavlakeSearch } from '@/components/WavlakeSearch';

// Types for our music player
interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  coverUrl?: string;
  audioUrl: string;
  genre?: string;
}

interface Playlist {
  id: string;
  name: string;
  tracks: Track[];
}

const Index = () => {
  useSeoMeta({
    title: 'ZapTunes - Modern Music Streaming',
    description: 'A modern music player built with React and Nostr, featuring WavLake integration.',
  });

  // WavLake API hooks
  const discoverWeekly = useWavlakeDiscoverWeekly(20);
  const trendingTracks = useWavlakeTrending(undefined, 20);
  const topTracks = useWavlakeTopTracks(undefined, 20);

  // State management
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState([70]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [currentPlaylist, setCurrentPlaylist] = useState<Playlist | null>(null);
  const [activeTab, setActiveTab] = useState<'discover' | 'trending' | 'top'>('discover');

  const audioRef = useRef<HTMLAudioElement>(null);

  // Convert WavLake data to our format and create playlists
  useEffect(() => {
    if (discoverWeekly.data || trendingTracks.data || topTracks.data) {
      const newPlaylists: Playlist[] = [];

      if (discoverWeekly.data) {
        newPlaylists.push({
          id: 'discover-weekly',
          name: 'Discover Weekly',
          tracks: discoverWeekly.data.map(wavlakeTrackToTrack)
        });
      }

      if (trendingTracks.data) {
        newPlaylists.push({
          id: 'trending-now',
          name: 'Trending Now',
          tracks: trendingTracks.data.map(wavlakeTrackToTrack)
        });
      }

      if (topTracks.data) {
        newPlaylists.push({
          id: 'top-tracks',
          name: 'Top Tracks',
          tracks: topTracks.data.map(wavlakeTrackToTrack)
        });
      }

      setPlaylists(newPlaylists);
      if (!currentPlaylist && newPlaylists.length > 0) {
        setCurrentPlaylist(newPlaylists[0]);
      }
    }
  }, [discoverWeekly.data, trendingTracks.data, topTracks.data, currentPlaylist]);

  const isLoading = discoverWeekly.isLoading || trendingTracks.isLoading || topTracks.isLoading;

  // Audio controls
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('ended', handleEnded);
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.play().catch(console.error);
    } else {
      audio.pause();
    }
  }, [isPlaying, currentTrack]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = volume[0] / 100;
  }, [volume]);

  const playTrack = (track: Track) => {
    setCurrentTrack(track);
    setIsPlaying(true);
    setCurrentTime(0);
  };

  const togglePlayPause = () => {
    if (!currentTrack && currentPlaylist?.tracks.length) {
      playTrack(currentPlaylist.tracks[0]);
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const playNext = () => {
    if (!currentTrack || !currentPlaylist) return;

    const currentIndex = currentPlaylist.tracks.findIndex(t => t.id === currentTrack.id);
    const nextIndex = (currentIndex + 1) % currentPlaylist.tracks.length;
    playTrack(currentPlaylist.tracks[nextIndex]);
  };

  const playPrevious = () => {
    if (!currentTrack || !currentPlaylist) return;

    const currentIndex = currentPlaylist.tracks.findIndex(t => t.id === currentTrack.id);
    const prevIndex = currentIndex === 0 ? currentPlaylist.tracks.length - 1 : currentIndex - 1;
    playTrack(currentPlaylist.tracks[prevIndex]);
  };

  const handleSeek = (value: number[]) => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = value[0];
    setCurrentTime(value[0]);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-3xl font-bold">WavLake Player</h1>
            <Skeleton className="h-10 w-32" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="bg-gray-800 border-gray-700">
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[1, 2, 3].map((j) => (
                      <div key={j} className="flex items-center space-x-3">
                        <Skeleton className="h-12 w-12 rounded" />
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white">
      <audio ref={audioRef} />

      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">ZapTunes</h1>
            <p className="text-gray-400">Discover and play amazing music with Lightning zaps</p>
            <a
              href="https://soapbox.pub/mkstack"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
            >
              Vibed with MKStack
            </a>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex-1 max-w-md">
              <WavlakeSearch onTrackSelect={playTrack} currentTrack={currentTrack} />
            </div>
            <Button variant="outline" className="text-white border-gray-600 hover:bg-gray-800">
              <Heart className="mr-2 h-4 w-4" />
              Favorites
            </Button>
            <Button className="bg-purple-600 hover:bg-purple-700">
              <Shuffle className="mr-2 h-4 w-4" />
              Shuffle
            </Button>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Playlists */}
          <div className="lg:col-span-2 space-y-6">
            {/* Tab Navigation */}
            <div className="flex space-x-1 bg-gray-800 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('discover')}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'discover' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Discover
              </button>
              <button
                onClick={() => setActiveTab('trending')}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'trending' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Trending
              </button>
              <button
                onClick={() => setActiveTab('top')}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'top' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Top Tracks
              </button>
            </div>

            {/* Display playlists based on active tab */}
            {playlists
              .filter(playlist => {
                if (activeTab === 'discover') return playlist.id === 'discover-weekly';
                if (activeTab === 'trending') return playlist.id === 'trending-now';
                if (activeTab === 'top') return playlist.id === 'top-tracks';
                return true;
              })
              .map((playlist) => (
                <Card key={playlist.id} className="bg-gray-800 border-gray-700">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>{playlist.name}</span>
                      <Badge variant="secondary">{playlist.tracks.length} tracks</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {playlist.tracks.length === 0 ? (
                      <div className="text-center text-gray-400 py-8">
                        <p>No tracks available</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {playlist.tracks.map((track) => (
                          <div
                            key={track.id}
                            className={`flex items-center space-x-4 p-3 rounded-lg cursor-pointer transition-colors ${
                              currentTrack?.id === track.id ? 'bg-gray-700' : 'hover:bg-gray-700/50'
                            }`}
                            onClick={() => playTrack(track)}
                          >
                            <Avatar className="h-12 w-12">
                              <AvatarImage src={track.coverUrl} alt={track.title} />
                              <AvatarFallback>{track.title.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <h3 className="font-medium">{track.title}</h3>
                              <p className="text-sm text-gray-400">{track.artist}</p>
                            </div>
                            <div className="text-sm text-gray-400">
                              {formatTime(track.duration)}
                            </div>
                            {track.genre && (
                              <Badge variant="outline" className="text-xs">
                                {track.genre}
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}

            {/* Loading and Error States */}
            {isLoading && (
              <Card className="bg-gray-800 border-gray-700">
                <CardContent className="p-6">
                  <div className="space-y-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className="flex items-center space-x-4">
                        <Skeleton className="h-12 w-12 rounded" />
                        <div className="space-y-2 flex-1">
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-3 w-1/2" />
                        </div>
                        <Skeleton className="h-4 w-16" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {(discoverWeekly.error || trendingTracks.error || topTracks.error) && (
              <Card className="bg-gray-800 border-gray-700">
                <CardContent className="p-6">
                  <div className="text-center text-red-400">
                    <p>Error loading tracks. Please try again later.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Now Playing */}
          <div className="space-y-6">
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle>Now Playing</CardTitle>
              </CardHeader>
              <CardContent>
                {currentTrack ? (
                  <div className="space-y-4">
                    <div className="aspect-square rounded-lg overflow-hidden bg-gray-700">
                      <img
                        src={currentTrack.coverUrl || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&h=400&fit=crop'}
                        alt={currentTrack.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="text-center">
                      <h3 className="text-xl font-bold">{currentTrack.title}</h3>
                      <p className="text-gray-400">{currentTrack.artist}</p>
                      <p className="text-sm text-gray-500">{currentTrack.album}</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-gray-400 py-8">
                    <p>Select a track to play</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Player Controls */}
            <Card className="bg-gray-800 border-gray-700">
              <CardContent className="p-6">
                <div className="space-y-4">
                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <Slider
                      value={[currentTime]}
                      max={currentTrack?.duration || 100}
                      step={1}
                      className="w-full"
                      onValueChange={handleSeek}
                    />
                    <div className="flex justify-between text-sm text-gray-400">
                      <span>{formatTime(currentTime)}</span>
                      <span>{currentTrack ? formatTime(currentTrack.duration) : '0:00'}</span>
                    </div>
                  </div>

                  {/* Control Buttons */}
                  <div className="flex items-center justify-center space-x-4">
                    <Button variant="ghost" size="icon" onClick={playPrevious}>
                      <SkipBack className="h-6 w-6" />
                    </Button>
                    <Button
                      size="icon"
                      className="h-14 w-14 rounded-full bg-purple-600 hover:bg-purple-700"
                      onClick={togglePlayPause}
                    >
                      {isPlaying ? (
                        <Pause className="h-6 w-6" />
                      ) : (
                        <Play className="h-6 w-6" />
                      )}
                    </Button>
                    <Button variant="ghost" size="icon" onClick={playNext}>
                      <SkipForward className="h-6 w-6" />
                    </Button>
                  </div>

                  {/* Volume Control */}
                  <div className="flex items-center space-x-2">
                    <Volume2 className="h-4 w-4 text-gray-400" />
                    <Slider
                      value={volume}
                      max={100}
                      step={1}
                      className="flex-1"
                      onValueChange={setVolume}
                    />
                  </div>

                  {/* Additional Controls */}
                  <div className="flex items-center justify-center space-x-2">
                    <Button variant="ghost" size="icon">
                      <Shuffle className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon">
                      <Repeat className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon">
                      <Heart className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;