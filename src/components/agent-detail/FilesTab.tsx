import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { styled } from 'nativewind';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

interface FilesTabProps {
    currentPath: string;
    files: any[];
    fileContent: string | null;
    isLoadingFiles: boolean;
    onFetchFiles: (path?: string) => void;
    onFileClick: (file: any) => void;
    setFileContent: (content: string | null) => void;
}

const FilesTab: React.FC<FilesTabProps> = React.memo(({
    currentPath,
    files,
    fileContent,
    isLoadingFiles,
    onFetchFiles,
    onFileClick,
    setFileContent
}) => {
    return (
        <StyledView className="bg-slate-900 rounded-xl border border-slate-800 p-4 min-h-[400px]">
            <StyledView className="flex-row items-center justify-between mb-4 pb-2 border-b border-gray-800">
                <StyledText className="text-gray-400 text-xs font-mono flex-1 mr-2" numberOfLines={1}>{currentPath}</StyledText>
                <StyledTouchableOpacity onPress={() => onFetchFiles(currentPath)} disabled={isLoadingFiles}>
                    <StyledText className="text-blue-400 font-bold text-xs">{isLoadingFiles ? 'Loading...' : 'Refresh'}</StyledText>
                </StyledTouchableOpacity>
            </StyledView>

            {fileContent !== null ? (
                <StyledView>
                    <StyledView className="flex-row justify-between mb-2">
                        <StyledText className="text-white font-bold text-xs">File Content</StyledText>
                        <StyledTouchableOpacity onPress={() => setFileContent(null)}>
                            <StyledText className="text-blue-400 text-xs">Close</StyledText>
                        </StyledTouchableOpacity>
                    </StyledView>
                    <StyledScrollView className="bg-black p-2 rounded h-80">
                        <StyledText className="text-green-400 font-mono text-xs">{fileContent}</StyledText>
                    </StyledScrollView>
                </StyledView>
            ) : (
                <StyledView>
                    {currentPath !== '/' && (
                        <StyledTouchableOpacity
                            className="p-3 border-b border-gray-800 flex-row items-center"
                            onPress={() => onFetchFiles(currentPath + '/..')}
                        >
                            <StyledText className="text-yellow-500 font-bold mr-2">📂</StyledText>
                            <StyledText className="text-gray-300">..</StyledText>
                        </StyledTouchableOpacity>
                    )}
                    {files.map((file, i) => (
                        <StyledTouchableOpacity
                            key={`${file.name || ''}-${i}`}
                            className="p-3 border-b border-gray-800 flex-row items-center"
                            onPress={() => onFileClick(file)}
                        >
                            <StyledText className="text-xl mr-3">{file.isDir ? '📂' : '📄'}</StyledText>
                            <StyledView className="flex-1">
                                <StyledText className={`${file.isDir ? 'text-blue-300 font-bold' : 'text-gray-300'}`}>{file.name}</StyledText>
                                {!file.isDir && <StyledText className="text-gray-600 text-[10px]">{file.size} bytes</StyledText>}
                            </StyledView>
                        </StyledTouchableOpacity>
                    ))}
                    {files.length === 0 && !isLoadingFiles && (
                        <StyledText className="text-gray-500 text-center py-8">Empty Directory</StyledText>
                    )}
                </StyledView>
            )}
        </StyledView>
    );
});

export default FilesTab;
