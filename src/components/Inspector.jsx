import { useEffect, useRef } from 'react';
import { Image as ImageIcon, Layers, Type } from 'lucide-react';
import InspectorHead from './inspector/InspectorHead';
import TextInspector from './inspector/TextInspector';
import ImageInspector from './inspector/ImageInspector';
import MultiInspector from './inspector/MultiInspector';
import CanvasInspector from './inspector/CanvasInspector';

export default function Inspector({
  layers,
  activeId,
  background,
  focusToken,
  onUpdateLayer,
  onUpdateBackground,
  onPlace,
  onDuplicate,
  onDelete,
  onBringToFront,
  onSendToBack,
  onMakeBackground,
  onFillCanvas,
  onStartCrop,
  onClearCanvas,
  onAlign,
  onDistribute,
  onGroup,
  onUngroup,
  onToggleLock,
  onRename,
  onTextStyle,
  setTextStyles,
  textStyles,
  layersCount,
  openEyedropper,
  onReplaceImage,
}) {
  const scrollRef = useRef(null);
  const layer = layers.length === 1 ? layers[0] : null;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [activeId, layers.length]);

  return (
    <aside className="panel inspector">
      {layers.length > 1 ? (
        <>
          <InspectorHead
            icon={<Layers size={14} />}
            title="Multiple layers"
            subtitle={`${layers.length} selected · align, group or edit together`}
            onDelete={onDelete}
          />
          <div className="inspector-scroll" ref={scrollRef}>
            <MultiInspector
              layers={layers}
              onAlign={onAlign}
              onDistribute={onDistribute}
              onGroup={onGroup}
              onUngroup={onUngroup}
              onDelete={onDelete}
            />
          </div>
        </>
      ) : layer ? (
        <>
          <InspectorHead
            icon={layer.type === 'text' ? <Type size={14} /> : <ImageIcon size={14} />}
            title={layer.type === 'text' ? 'Text' : 'Image'}
            subtitle={
              layer.type === 'text'
                ? `${layer.fontFamily} · ${Math.round(layer.fontSize)} px`
                : `${Math.round(layer.w)} × ${Math.round(layer.h)} px`
            }
            onDuplicate={onDuplicate}
            onDelete={onDelete}
          />
          <div className="inspector-scroll" ref={scrollRef}>
            {layer.type === 'text' ? (
              <TextInspector
                layer={layer}
                focusToken={focusToken}
                onUpdateLayer={onUpdateLayer}
                onPlace={onPlace}
                onDuplicate={onDuplicate}
                onDelete={onDelete}
                onBringToFront={onBringToFront}
                onSendToBack={onSendToBack}
                onToggleLock={onToggleLock}
                onRename={onRename}
                onTextStyle={onTextStyle}
                setTextStyles={setTextStyles}
                textStyles={textStyles}
                openEyedropper={openEyedropper}
              />
            ) : (
              <ImageInspector
                layer={layer}
                onUpdateLayer={onUpdateLayer}
                onPlace={onPlace}
                onDuplicate={onDuplicate}
                onDelete={onDelete}
                onBringToFront={onBringToFront}
                onSendToBack={onSendToBack}
                onMakeBackground={onMakeBackground}
                onFillCanvas={onFillCanvas}
                onStartCrop={onStartCrop}
                onToggleLock={onToggleLock}
                onRename={onRename}
                onReplaceImage={onReplaceImage}
              />
            )}
          </div>
        </>
      ) : (
        <>
          <InspectorHead
            icon={
              <span
                className="gradient-dot"
                style={{
                  background:
                    background.type === 'gradient'
                      ? `linear-gradient(135deg, ${background.from}, ${background.to})`
                      : background.color,
                }}
              />
            }
            title="Canvas"
            subtitle="Background & composition"
          />
          <div className="inspector-scroll" ref={scrollRef}>
            <CanvasInspector
              background={background}
              onUpdateBackground={onUpdateBackground}
              onClear={onClearCanvas}
              layersCount={layersCount}
              openEyedropper={openEyedropper}
            />
          </div>
        </>
      )}
    </aside>
  );
}
