import React from 'react';
import { View, Text, Image } from 'react-native';
import { styled } from 'nativewind';
import { Image as ImageIcon } from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledImage = styled(Image);

interface ScreenshotsTabProps {
    screenshots: any[];
    loading: boolean;
    API_URL: string;
    token: string | null;
}

const ScreenshotsTab: React.FC<ScreenshotsTabProps> = React.memo(({ screenshots, loading, API_URL, token }) => {
    return (
        <StyledView>
            <StyledText className="text-white font-bold text-lg mb-4">Screenshots Gallery</StyledText>
            {loading ? (
                <StyledText className="text-slate-500 text-center py-20">Loading gallery...</StyledText>
            ) : screenshots.length > 0 ? (
                <StyledView className="flex-row flex-wrap gap-2">
                    {screenshots.map((s, i) => (
                        <StyledView key={`${s.Timestamp || ''}-${i}`} className="w-[48%] bg-slate-900 rounded-lg overflow-hidden border border-slate-800">
                            <StyledImage
                                source={{ uri: `${API_URL}${s.Url}&token=${token}` }}
                                className="w-full h-32 bg-black"
                                resizeMode="cover"
                            />
                            <StyledView className="p-2">
                                <StyledText className="text-slate-400 text-[9px] font-mono" numberOfLines={1}>{new Date(s.Timestamp).toLocaleString()}</StyledText>
                                {s.IsAlert && (
                                    <StyledView className="mt-1 bg-red-900/30 self-start px-1 rounded border border-red-500/50">
                                        <StyledText className="text-red-400 text-[8px] font-bold">ALERT</StyledText>
                                    </StyledView>
                                )}
                            </StyledView>
                        </StyledView>
                    ))}
                </StyledView>
            ) : (
                <StyledView className="py-20 items-center justify-center">
                    <ImageIcon size={48} color="#1e293b" />
                    <StyledText className="text-slate-600 mt-4 text-center">No screenshots captured yet.</StyledText>
                </StyledView>
            )}
        </StyledView>
    );
});

export default ScreenshotsTab;
