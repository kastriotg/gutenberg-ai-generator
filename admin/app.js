/**
 * Gutenberg AI Block Generator - Admin App
 */
(function () {
    const { createElement: el, useState, useEffect, useRef } = wp.element;
    const { Spinner, Button, TextareaControl, TextControl, Notice } = wp.components;
    const apiFetch = wp.apiFetch;

    const PROVIDERS = {
        anthropic: { label: 'Claude (Anthropic)', logo: 'A', color: '#d97e4a', modelPlaceholder: 'claude-sonnet-4-20250514', keyPlaceholder: 'sk-ant-...', supportsImageReference: true },
        openai: { label: 'OpenAI', logo: 'O', color: '#19c37d', modelPlaceholder: 'gpt-4o', keyPlaceholder: 'sk-...', supportsImageReference: true },
        groq: { label: 'Groq', logo: 'G', color: '#f55036', modelPlaceholder: 'llama-3.3-70b-versatile', keyPlaceholder: 'gsk_...', supportsImageReference: false },
        xai: { label: 'xAI', logo: 'X', color: '#9bb3ff', modelPlaceholder: 'grok-4-fast-non-reasoning', keyPlaceholder: 'xai-...', supportsImageReference: false },
        together: { label: 'Together AI', logo: 'T', color: '#7dd3fc', modelPlaceholder: 'meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo', keyPlaceholder: '...', supportsImageReference: false },
        gemini: { label: 'Google Gemini', logo: 'Gm', color: '#fbbc04', modelPlaceholder: 'gemini-2.5-flash', keyPlaceholder: 'AIza...', supportsImageReference: true },
    };

    function cx(...args) { return args.filter(Boolean).join(' '); }

    const PREVIEW_BASE_CSS = `
        html, body {
            margin: 0;
            padding: 0;
            background: #ffffff;
            color: #111827;
            font-family: Arial, sans-serif;
        }

        body {
            min-height: 100%;
        }

        #gaig-preview-root {
            padding: 24px;
        }

        img {
            max-width: 100%;
            height: auto;
        }
    `;

    function titleCase(value) {
        return String(value || '')
            .replace(/[-_]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .replace(/\b\w/g, ch => ch.toUpperCase());
    }

    function buildPreviewAttributes(attributeDefs) {
        return Object.entries(attributeDefs || {}).reduce((acc, [name, def]) => {
            if (def && Object.prototype.hasOwnProperty.call(def, 'default')) {
                acc[name] = def.default;
                return acc;
            }

            switch (def?.type) {
                case 'string':
                    acc[name] = titleCase(name);
                    break;
                case 'number':
                case 'integer':
                    acc[name] = 3;
                    break;
                case 'boolean':
                    acc[name] = true;
                    break;
                case 'array':
                    acc[name] = [];
                    break;
                case 'object':
                    acc[name] = {};
                    break;
                default:
                    acc[name] = '';
                    break;
            }

            return acc;
        }, {});
    }

    function PreviewRichTextContent({ tagName = 'div', value = '', className }) {
        return el(tagName, {
            className,
            dangerouslySetInnerHTML: { __html: value || '' },
        });
    }

    function PreviewRichText({ tagName = 'div', value = '', className, placeholder }) {
        return el(tagName, {
            className,
            dangerouslySetInnerHTML: { __html: value || placeholder || '' },
        });
    }

    function PreviewButton({ children, className, href, style, onClick }) {
        const tagName = href ? 'a' : 'button';
        return el(tagName, {
            className,
            href: href || undefined,
            style,
            onClick: onClick || undefined,
            type: href ? undefined : 'button',
        }, children);
    }

    function PreviewTextControl({ label, value, help, className }) {
        return el('label', { className: className || '' },
            label && el('span', { style: { display: 'block', marginBottom: '6px', fontSize: '12px', color: '#4b5563' } }, label),
            el('input', {
                type: 'text',
                value: value || '',
                readOnly: true,
                style: {
                    width: '100%',
                    padding: '8px 10px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    background: '#f9fafb',
                },
            }),
            help && el('small', { style: { display: 'block', marginTop: '6px', color: '#6b7280' } }, help)
        );
    }

    function PreviewPanelBody({ title, children }) {
        return el('section', {
            style: {
                marginBottom: '16px',
                padding: '14px',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                background: '#ffffff',
            },
        },
            title && el('h4', { style: { margin: '0 0 12px', fontSize: '14px' } }, title),
            children
        );
    }

    function PreviewInspectorControls() {
        return null;
    }

    function PreviewMediaUploadCheck({ children }) {
        return typeof children === 'function' ? children({}) : children || null;
    }

    function PreviewMediaUpload({ render }) {
        if (typeof render !== 'function') {
            return null;
        }

        return render({
            open: function() {},
        });
    }

    function createPreviewBlockProps(extraProps) {
        return {
            className: 'wp-block-gaig-preview',
            ...(extraProps || {}),
        };
    }

    function buildPreviewProps(attributeDefs) {
        const attributes = buildPreviewAttributes(attributeDefs);
        return {
            attributes,
            setAttributes: function() {},
            className: 'wp-block-gaig-preview',
            clientId: 'gaig-preview',
            context: {},
            isSelected: false,
            style: {},
        };
    }

    function executePreviewBody(functionBody, props) {
        const useBlockProps = function(extraProps) {
            return createPreviewBlockProps(extraProps);
        };
        const PreviewRichTextShim = function(previewProps) {
            return PreviewRichText(previewProps);
        };

        useBlockProps.save = function(extraProps) {
            return createPreviewBlockProps(extraProps);
        };

        PreviewRichTextShim.Content = PreviewRichTextContent;
        PreviewRichTextShim.__experimentalContent = PreviewRichTextContent;

        const renderFn = new Function(
            'props',
            'helpers',
            `
            props = props || {};
            props.attributes = props.attributes || {};
            props.context = props.context || {};
            props.style = props.style || {};
            var attributes = props.attributes;
            var setAttributes = props.setAttributes || function(){};
            var el = helpers.el;
            var Fragment = helpers.Fragment;
            var RichText = helpers.RichText;
            var MediaUpload = helpers.MediaUpload;
            var MediaUploadCheck = helpers.MediaUploadCheck;
            var InspectorControls = helpers.InspectorControls;
            var PanelBody = helpers.PanelBody;
            var TextControl = helpers.TextControl;
            var Button = helpers.Button;
            var useBlockProps = helpers.useBlockProps;
            var __ = helpers.__;
            ${functionBody}
            `
        );

        return renderFn(props, {
            el,
            Fragment: wp.element.Fragment,
            RichText: PreviewRichTextShim,
            MediaUpload: PreviewMediaUpload,
            MediaUploadCheck: PreviewMediaUploadCheck,
            InspectorControls: PreviewInspectorControls,
            PanelBody: PreviewPanelBody,
            TextControl: PreviewTextControl,
            Button: PreviewButton,
            useBlockProps,
            __: function(text) {
                return text;
            },
        });
    }

    function RenderedPreview({ blockData }) {
        const iframeRef = useRef(null);
        const [error, setError] = useState('');

        useEffect(() => {
            const iframe = iframeRef.current;
            if (!iframe || !blockData?.save_js) {
                return undefined;
            }

            const doc = iframe.contentDocument;
            if (!doc) {
                setError('Preview could not start because the preview frame was unavailable.');
                return undefined;
            }

            setError('');
            doc.open();
            doc.write(`<!doctype html><html><head><meta charset="utf-8"><style>${PREVIEW_BASE_CSS}</style><style>${blockData.style_css || ''}</style></head><body><div id="gaig-preview-root"></div></body></html>`);
            doc.close();

            const rootNode = doc.getElementById('gaig-preview-root');
            let reactRoot = null;
            const resizeFrame = () => {
                const nextHeight = Math.max((doc.documentElement?.scrollHeight || rootNode?.scrollHeight || 0) + 8, 360);
                iframe.style.height = `${nextHeight}px`;
            };

            try {
                const previewProps = buildPreviewProps(blockData.attributes);
                let previewElement;

                try {
                    previewElement = executePreviewBody(blockData.save_js, previewProps);
                } catch (saveError) {
                    previewElement = executePreviewBody(blockData.edit_js, previewProps);
                }

                if (wp.element.createRoot) {
                    reactRoot = wp.element.createRoot(rootNode);
                    reactRoot.render(previewElement);
                } else {
                    wp.element.render(previewElement, rootNode);
                }

                iframe.style.height = '360px';
                setTimeout(resizeFrame, 0);
                Array.from(doc.images || []).forEach(image => {
                    image.addEventListener('load', resizeFrame);
                });
            } catch (previewError) {
                setError(previewError?.message || 'Generated code could not be rendered in the preview.');
            }

            return () => {
                if (reactRoot && reactRoot.unmount) {
                    reactRoot.unmount();
                }
            };
        }, [blockData]);

        return el('section', { className: 'gaig-rendered-preview' },
            el('div', { className: 'gaig-rendered-preview__header' },
                el('div', null,
                    el('p', { className: 'gaig-attr-label' }, 'Rendered Preview'),
                    el('p', { className: 'gaig-rendered-preview__copy' }, 'This uses generated save markup plus CSS with placeholder/default attribute values before the block is written to disk.')
                )
            ),
            el('iframe', {
                ref: iframeRef,
                className: 'gaig-rendered-preview__frame',
                title: `${blockData?.title || 'Generated block'} preview`,
            }),
            error && el('div', { className: 'gaig-rendered-preview__error' }, error)
        );
    }

    function readFileAsDataUrl(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error('Failed to read the selected image.'));
            reader.readAsDataURL(file);
        });
    }

    function formatFileSize(bytes) {
        if (!bytes) return '';
        if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }

    function App() {
        const [tab, setTab] = useState('generator');
        const [blocks, setBlocks] = useState([]);
        const [notice, setNotice] = useState(null);
        const [activeProvider, setActiveProvider] = useState('anthropic');

        const showNotice = (type, msg) => {
            setNotice({ type, msg });
            setTimeout(() => setNotice(null), 6000);
        };

        const getErrorMessage = (err, fallback) => err?.message || err?.data?.message || fallback;

        const refreshBlocks = () => {
            apiFetch({ path: '/block-gen/v1/blocks' })
                .then(setBlocks)
                .catch(err => showNotice('error', err.message || 'Failed to load blocks.'));
        };

        useEffect(() => {
            refreshBlocks();
            apiFetch({ path: '/block-gen/v1/settings' })
                .then(s => { if (s.active_provider) setActiveProvider(s.active_provider); })
                .catch(() => {});
        }, []);

        return el('div', { className: 'gaig-app' },
            el(Header, { tab, setTab, activeProvider }),
            notice && el('div', { className: 'gaig-notice-wrap' },
                el(Notice, {
                    status: notice.type === 'error' ? 'error' : 'success',
                    isDismissible: true,
                    onRemove: () => setNotice(null),
                }, notice.msg)
            ),
            tab === 'generator' && el(GeneratorTab, { showNotice, refreshBlocks, activeProvider, getErrorMessage }),
            tab === 'library' && el(LibraryTab, { blocks, refreshBlocks, showNotice, getErrorMessage }),
            tab === 'settings' && el(SettingsTab, { showNotice, activeProvider, setActiveProvider, getErrorMessage }),
        );
    }

    function Header({ tab, setTab, activeProvider }) {
        const prov = PROVIDERS[activeProvider] || PROVIDERS.anthropic;
        const tabs = [
            { id: 'generator', label: 'Generator' },
            { id: 'library', label: 'My Blocks' },
            { id: 'settings', label: 'Settings' },
        ];

        return el('header', { className: 'gaig-header' },
            el('div', { className: 'gaig-header__brand' },
                el('span', { className: 'gaig-header__icon' }, '[]'),
                el('div', null,
                    el('h1', null, 'AI Block Generator'),
                    el('p', null, 'Describe a block - watch it appear')
                )
            ),
            el('div', { className: 'gaig-header__center' },
                el('div', { className: 'gaig-provider-pill', style: { '--prov-color': prov.color } },
                    el('span', null, prov.logo),
                    el('span', null, prov.label),
                    el('span', { className: 'gaig-provider-pill__dot' })
                )
            ),
            el('nav', { className: 'gaig-header__nav' },
                ...tabs.map(t =>
                    el('button', {
                        key: t.id,
                        className: cx('gaig-tab-btn', tab === t.id && 'is-active'),
                        onClick: () => setTab(t.id),
                    }, t.label)
                )
            )
        );
    }

    function GeneratorTab({ showNotice, refreshBlocks, activeProvider, getErrorMessage }) {
        const [prompt, setPrompt] = useState('');
        const [provider, setProvider] = useState(activeProvider);
        const [loading, setLoading] = useState(false);
        const [blockData, setBlockData] = useState(null);
        const [conversation, setConversation] = useState([]);
        const [followUp, setFollowUp] = useState('');
        const [referenceImages, setReferenceImages] = useState([]);
        const [imageLoading, setImageLoading] = useState(false);
        const [refining, setRefining] = useState(false);
        const [saving, setSaving] = useState(false);
        const [saved, setSaved] = useState(false);

        useEffect(() => { setProvider(activeProvider); }, [activeProvider]);

        const examples = [
            'Create a hero section with an uploadable background image and an editable headline',
            'Create a simple card with a title, short paragraph, and a button',
            'Create a testimonial block with a quote, author name, and avatar image',
            'Create a call-to-action banner with headline, subtext, and a link button',
        ];
        const prov = PROVIDERS[provider] || PROVIDERS.anthropic;
        const activeReferenceImages = prov.supportsImageReference ? referenceImages : [];

        const onReferenceImageSelected = async (event) => {
            const files = Array.from(event.target.files || []);
            event.target.value = '';

            if (!files.length) return;

            const nextFiles = files.slice(0, Math.max(0, 6 - referenceImages.length));
            const validFiles = [];

            for (const file of nextFiles) {
                if (!file.type.startsWith('image/')) {
                    showNotice('error', `"${file.name}" is not an image file.`);
                    return;
                }
                if (file.size > 4 * 1024 * 1024) {
                    showNotice('error', `"${file.name}" is larger than 4 MB.`);
                    return;
                }
                validFiles.push(file);
            }

            if (!validFiles.length) return;

            setImageLoading(true);
            try {
                const loadedImages = await Promise.all(validFiles.map(async (file) => ({
                    name: file.name,
                    mime: file.type,
                    size: file.size,
                    data_url: await readFileAsDataUrl(file),
                })));

                setReferenceImages(current => {
                    const existingNames = new Set(current.map(image => image.name));
                    const uniqueImages = loadedImages.filter(image => !existingNames.has(image.name));
                    return [...current, ...uniqueImages].slice(0, 6);
                });
            } catch (err) {
                showNotice('error', getErrorMessage(err, 'Failed to load the selected image.'));
            } finally {
                setImageLoading(false);
            }
        };

        const generate = async () => {
            if (!prompt.trim()) return;
            setLoading(true);
            setBlockData(null);
            setConversation([]);
            setFollowUp('');
            setSaved(false);
            try {
                const res = await apiFetch({
                    path: '/block-gen/v1/generate',
                    method: 'POST',
                    data: { prompt, provider, reference_images: activeReferenceImages },
                });
                setBlockData(res.block_data);
                setConversation([
                    { role: 'user', content: prompt },
                    { role: 'assistant', content: `Created an initial ${res.block_data.title || 'block'} preview. You can keep refining it before saving.${activeReferenceImages.length ? ` I also used your ${activeReferenceImages.length} attached reference ${activeReferenceImages.length === 1 ? 'image' : 'images'}.` : ''}` },
                ]);
            } catch (err) {
                showNotice('error', getErrorMessage(err, 'Generation failed. Check your provider settings.'));
            } finally {
                setLoading(false);
            }
        };

        const refine = async () => {
            if (!blockData || !followUp.trim()) return;
            const userMessage = followUp.trim();
            const nextHistory = [...conversation, { role: 'user', content: userMessage }];

            setRefining(true);
            setFollowUp('');
            setConversation(nextHistory);

            try {
                const res = await apiFetch({
                    path: '/block-gen/v1/refine',
                    method: 'POST',
                    data: {
                        message: userMessage,
                        provider,
                        block_data: blockData,
                        history: nextHistory,
                        reference_images: activeReferenceImages,
                    },
                });

                setBlockData(res.block_data);
                setSaved(false);
                setConversation(current => [...current, { role: 'assistant', content: res.reply || 'Updated the block preview.' }]);
            } catch (err) {
                setConversation(current => current.filter((msg, index) => !(index === current.length - 1 && msg.role === 'user' && msg.content === userMessage)));
                showNotice('error', getErrorMessage(err, 'Refinement failed.'));
            } finally {
                setRefining(false);
            }
        };

        const save = async () => {
            if (!blockData) return;
            setSaving(true);
            try {
                await apiFetch({ path: '/block-gen/v1/save', method: 'POST', data: { block_data: blockData } });
                setSaved(true);
                refreshBlocks();
                showNotice('success', `Block "${blockData.title}" saved. Refresh or reopen the Gutenberg editor, then search for "${blockData.title}" in the inserter.`);
            } catch (err) {
                showNotice('error', getErrorMessage(err, 'Save failed.'));
            } finally {
                setSaving(false);
            }
        };

        return el('div', { className: 'gaig-generator' },
            el('div', { className: 'gaig-generator__prompt-area' },
                el('div', { className: 'gaig-section-title' }, 'Describe Your Block'),
                el('div', { className: 'gaig-provider-toggle' },
                    el('span', { className: 'gaig-provider-toggle__label' }, 'AI Provider'),
                    el('div', { className: 'gaig-provider-btns gaig-provider-btns--wrap' },
                        ...Object.entries(PROVIDERS).map(([id, p]) =>
                            el('button', {
                                key: id,
                                className: cx('gaig-provider-btn', provider === id && 'is-active'),
                                style: provider === id ? { '--prov-color': p.color } : {},
                                onClick: () => { setProvider(id); setBlockData(null); setSaved(false); },
                            },
                                el('span', null, p.logo),
                                el('span', null, p.label)
                            )
                        )
                    )
                ),
                el(TextareaControl, {
                    label: '',
                    placeholder: 'e.g. "Create a header with an image upload and an editable title"',
                    value: prompt,
                    rows: 4,
                    onChange: setPrompt,
                }),
                el('div', { className: 'gaig-reference' },
                    el('div', { className: 'gaig-reference__header' },
                        el('div', null,
                            el('div', { className: 'gaig-section-title' }, 'Reference Images'),
                            el('p', { className: 'gaig-reference__copy' }, 'Optional: upload desktop, tablet, and mobile screenshots from Figma or any mockup tool to guide layout and responsive behavior. Best with OpenAI, Claude, or Gemini.')
                        ),
                        el('label', { className: cx('gaig-upload-btn', imageLoading && 'is-loading') },
                            imageLoading ? 'Loading...' : 'Add Images',
                            el('input', {
                                type: 'file',
                                accept: 'image/*',
                                multiple: true,
                                onChange: onReferenceImageSelected,
                                disabled: imageLoading || loading || refining || referenceImages.length >= 6,
                            })
                        )
                    ),
                    referenceImages.length > 0 && el('div', { className: 'gaig-reference__summary' },
                        el('span', { className: 'gaig-reference__count' }, `${referenceImages.length}/6 images attached`),
                        el('span', { className: 'gaig-reference__copy' }, prov.supportsImageReference
                            ? 'These images will be included with generation and follow-up chat refinements until you remove them.'
                            : `${prov.label} is currently set, so these images are stored here but not sent. Switch to OpenAI, Claude, or Gemini to use them.`)
                    ),
                    referenceImages.length > 0 && el('div', { className: 'gaig-reference__grid' },
                        ...referenceImages.map((image, index) =>
                            el('div', { key: `${image.name}-${index}`, className: 'gaig-reference__card' },
                                el('img', {
                                    src: image.data_url,
                                    alt: image.name || 'Reference image',
                                    className: 'gaig-reference__thumb',
                                }),
                                el('div', { className: 'gaig-reference__meta' },
                                    el('strong', null, image.name || 'Reference image'),
                                    el('span', null, `${image.mime || 'image'}${image.size ? ` • ${formatFileSize(image.size)}` : ''}`),
                                    el('p', null, `Reference ${index + 1}${referenceImages.length > 1 ? ' in this set' : ''}.`)
                                ),
                                el(Button, {
                                    variant: 'secondary',
                                    onClick: () => setReferenceImages(current => current.filter((_, imageIndex) => imageIndex !== index)),
                                    disabled: loading || refining || imageLoading,
                                }, 'Remove')
                            )
                        )
                    )
                ),
                el('div', { className: 'gaig-examples' },
                    el('span', { className: 'gaig-examples__label' }, 'Try:'),
                    ...examples.map((ex, i) =>
                        el('button', { key: i, className: 'gaig-example-chip', onClick: () => setPrompt(ex) }, ex)
                    )
                ),
                el('div', { className: 'gaig-generator__actions' },
                    el(Button, {
                        variant: 'primary',
                        className: cx('gaig-generate-btn', `is-${provider}`),
                        onClick: generate,
                        disabled: loading || !prompt.trim(),
                        isBusy: loading,
                        style: { '--prov-color': prov.color },
                    }, loading ? 'Generating...' : `${prov.logo} Generate with ${prov.label}`)
                )
            ),
            loading && el('div', { className: 'gaig-loading' },
                el(Spinner),
                el('p', null, `${prov.label} is crafting your block...`)
            ),
            blockData && !loading && el(BlockPreview, {
                blockData,
                onSave: save,
                saving,
                saved,
                provider,
                conversation,
                followUp,
                setFollowUp,
                referenceImages,
                onRefine: refine,
                refining,
            })
        );
    }

    function BlockPreview({ blockData, onSave, saving, saved, provider, conversation, followUp, setFollowUp, referenceImages, onRefine, refining }) {
        const [showCode, setShowCode] = useState(false);
        const prov = PROVIDERS[blockData._provider || provider] || PROVIDERS.anthropic;

        return el('div', { className: 'gaig-preview' },
            el('div', { className: 'gaig-preview__header' },
                el('div', { className: 'gaig-preview__meta' },
                    el('div', { className: 'gaig-preview__badges' },
                        el('span', { className: 'gaig-badge' }, 'Generated'),
                        el('span', { className: 'gaig-badge gaig-badge--provider', style: { '--prov-color': prov.color } }, `${prov.logo} ${prov.label}`)
                    ),
                    el('h2', null, blockData.title),
                    el('p', { className: 'gaig-preview__desc' }, blockData.description),
                    !saved && el('p', { className: 'gaig-preview__desc' }, 'This is an unsaved preview. You can keep chatting and refining it before saving it to WordPress.'),
                    saved && el('p', { className: 'gaig-preview__desc' }, 'Saved to disk. Refresh or reopen the editor to load the newly registered block.')
                ),
                el('div', { className: 'gaig-preview__actions' },
                    el(Button, { variant: 'secondary', onClick: () => setShowCode(v => !v), size: 'small' }, showCode ? 'Hide Code' : 'View Code'),
                    el(Button, {
                        variant: saved ? 'secondary' : 'primary',
                        onClick: onSave,
                        disabled: saving || saved,
                        isBusy: saving,
                        className: cx('gaig-save-btn', saved && 'is-saved'),
                    }, saved ? 'Saved to WordPress' : saving ? 'Saving...' : 'Save Block')
                )
            ),
            el(RenderedPreview, { blockData }),
            el('div', { className: 'gaig-preview__attributes' },
                el('p', { className: 'gaig-attr-label' }, 'Attributes'),
                el('div', { className: 'gaig-attr-grid' },
                    ...Object.entries(blockData.attributes || {}).map(([name, def]) =>
                        el('div', { key: name, className: 'gaig-attr-chip' },
                            el('span', { className: 'gaig-attr-name' }, name),
                            el('span', { className: 'gaig-attr-type' }, def.type)
                        )
                    )
                )
            ),
            el('div', { className: 'gaig-chat' },
                el('div', { className: 'gaig-chat__header' },
                    el('p', { className: 'gaig-attr-label' }, 'Refine With Chat'),
                    el('span', { className: 'gaig-chat__hint' }, referenceImages.length ? `${referenceImages.length} reference ${referenceImages.length === 1 ? 'image' : 'images'} attached.` : 'The conversation stays here until you refresh this page.')
                ),
                el('div', { className: 'gaig-chat__messages' },
                    ...(conversation || []).map((message, index) =>
                        el('div', {
                            key: index,
                            className: cx('gaig-chat__message', message.role === 'assistant' ? 'is-assistant' : 'is-user'),
                        },
                            el('span', { className: 'gaig-chat__role' }, message.role === 'assistant' ? 'AI' : 'You'),
                            el('p', null, message.content)
                        )
                    )
                ),
                el('div', { className: 'gaig-chat__composer' },
                    el(TextareaControl, {
                        label: '',
                        value: followUp,
                        rows: 3,
                        placeholder: 'e.g. Make the button full width on mobile and add a subtitle under the heading.',
                        onChange: setFollowUp,
                        disabled: refining,
                    }),
                    el('div', { className: 'gaig-chat__actions' },
                        el(Button, {
                            variant: 'primary',
                            onClick: onRefine,
                            disabled: refining || !followUp.trim(),
                            isBusy: refining,
                            className: 'gaig-generate-btn',
                            style: { '--prov-color': prov.color },
                        }, refining ? 'Updating...' : 'Send')
                    )
                )
            ),
            showCode && el('div', { className: 'gaig-code-viewer' },
                el('div', { className: 'gaig-code-section' },
                    el('div', { className: 'gaig-code-label' }, 'edit.js'),
                    el('pre', { className: 'gaig-code-block' }, blockData.edit_js)
                ),
                el('div', { className: 'gaig-code-section' },
                    el('div', { className: 'gaig-code-label' }, 'save.js'),
                    el('pre', { className: 'gaig-code-block' }, blockData.save_js)
                ),
                el('div', { className: 'gaig-code-section' },
                    el('div', { className: 'gaig-code-label' }, 'style.css'),
                    el('pre', { className: 'gaig-code-block' }, blockData.style_css)
                )
            )
        );
    }

    function LibraryTab({ blocks, refreshBlocks, showNotice, getErrorMessage }) {
        const [deleting, setDeleting] = useState(null);
        const [editingSlug, setEditingSlug] = useState(null);
        const [cssDraft, setCssDraft] = useState('');
        const [loadingCssSlug, setLoadingCssSlug] = useState(null);
        const [savingCssSlug, setSavingCssSlug] = useState(null);

        const deleteBlock = async (slug) => {
            setDeleting(slug);
            try {
                await apiFetch({ path: `/block-gen/v1/blocks/${slug}`, method: 'DELETE' });
                refreshBlocks();
                showNotice('success', `Block "${slug}" deleted.`);
            } catch (err) {
                showNotice('error', 'Delete failed: ' + getErrorMessage(err, 'Unknown error.'));
            } finally {
                setDeleting(null);
            }
        };

        const openCssEditor = async (slug) => {
            setLoadingCssSlug(slug);
            try {
                const res = await apiFetch({ path: `/block-gen/v1/blocks/${slug}/css` });
                setEditingSlug(slug);
                setCssDraft(res.css || '');
            } catch (err) {
                showNotice('error', 'Failed to load CSS: ' + getErrorMessage(err, 'Unknown error.'));
            } finally {
                setLoadingCssSlug(null);
            }
        };

        const closeCssEditor = () => {
            setEditingSlug(null);
            setCssDraft('');
        };

        const saveCss = async (slug) => {
            setSavingCssSlug(slug);
            try {
                await apiFetch({
                    path: `/block-gen/v1/blocks/${slug}/css`,
                    method: 'POST',
                    data: { css: cssDraft },
                });
                showNotice('success', `CSS for "${slug}" updated. Refresh the editor to see the changes.`);
                closeCssEditor();
            } catch (err) {
                showNotice('error', 'Failed to save CSS: ' + getErrorMessage(err, 'Unknown error.'));
            } finally {
                setSavingCssSlug(null);
            }
        };

        if (!blocks.length) {
            return el('div', { className: 'gaig-empty' },
                el('div', { className: 'gaig-empty__icon' }, '[ ]'),
                el('h3', null, 'No blocks yet'),
                el('p', null, 'Use the Generator tab to create your first AI block.')
            );
        }

        return el('div', { className: 'gaig-library' },
            el('div', { className: 'gaig-section-title' }, `${blocks.length} Generated Block${blocks.length !== 1 ? 's' : ''}`),
            el('div', { className: 'gaig-library__grid' },
                ...blocks.map(block =>
                    el('div', { key: block.slug, className: 'gaig-block-card' },
                        el('div', { className: 'gaig-block-card__icon' }, '[]'),
                        el('div', { className: 'gaig-block-card__info' },
                            el('h4', null, block.title),
                            el('code', null, block.name),
                            block.description && el('p', null, block.description),
                            editingSlug === block.slug && el('div', { className: 'gaig-css-editor' },
                                el('div', { className: 'gaig-css-editor__label' }, 'style.css'),
                                el(TextareaControl, {
                                    label: '',
                                    value: cssDraft,
                                    rows: 14,
                                    onChange: setCssDraft,
                                }),
                                el('div', { className: 'gaig-css-editor__actions' },
                                    el(Button, {
                                        variant: 'primary',
                                        isBusy: savingCssSlug === block.slug,
                                        disabled: savingCssSlug === block.slug,
                                        onClick: () => saveCss(block.slug),
                                    }, savingCssSlug === block.slug ? 'Saving...' : 'Save CSS'),
                                    el(Button, {
                                        variant: 'secondary',
                                        disabled: savingCssSlug === block.slug,
                                        onClick: closeCssEditor,
                                    }, 'Cancel')
                                )
                            )
                        ),
                        el('div', { className: 'gaig-block-card__actions gaig-block-card__actions--stack' },
                            el(Button, {
                                variant: 'secondary',
                                disabled: !!deleting || savingCssSlug === block.slug,
                                onClick: () => editingSlug === block.slug ? closeCssEditor() : openCssEditor(block.slug),
                            }, loadingCssSlug === block.slug ? 'Loading...' : editingSlug === block.slug ? 'Close CSS' : 'Edit CSS'),
                            el(Button, {
                                variant: 'tertiary',
                                isDestructive: true,
                                isBusy: deleting === block.slug,
                                disabled: !!deleting || savingCssSlug === block.slug,
                                onClick: () => { if (confirm(`Delete "${block.title}"?`)) deleteBlock(block.slug); },
                            }, 'Delete')
                        )
                    )
                )
            )
        );
    }

    function SettingsTab({ showNotice, activeProvider, setActiveProvider, getErrorMessage }) {
        const [selProv, setSelProv] = useState(activeProvider);
        const [saving, setSaving] = useState(false);
        const [providerState, setProviderState] = useState(() =>
            Object.keys(PROVIDERS).reduce((acc, key) => {
                acc[key] = { keyInput: '', model: PROVIDERS[key].modelPlaceholder, hasKey: false, maskedKey: '' };
                return acc;
            }, {})
        );

        useEffect(() => {
            apiFetch({ path: '/block-gen/v1/settings' }).then(res => {
                const nextState = { ...providerState };
                Object.entries(PROVIDERS).forEach(([key, meta]) => {
                    const providerSettings = res.providers?.[key] || {};
                    nextState[key] = {
                        keyInput: '',
                        model: providerSettings.model || meta.modelPlaceholder,
                        hasKey: !!providerSettings.has_key,
                        maskedKey: providerSettings.masked_key || '',
                    };
                });
                setProviderState(nextState);
                setSelProv(res.active_provider || 'anthropic');
            }).catch(() => {});
        }, []);

        const updateProviderState = (providerKey, patch) => {
            setProviderState(current => ({
                ...current,
                [providerKey]: { ...current[providerKey], ...patch },
            }));
        };

        const clearProviderKey = async (providerKey) => {
            setSaving(true);
            try {
                await apiFetch({
                    path: '/block-gen/v1/settings',
                    method: 'POST',
                    data: {
                        [`${providerKey}_api_key`]: '',
                        active_provider: selProv,
                    },
                });
                updateProviderState(providerKey, { keyInput: '', hasKey: false, maskedKey: '' });
                showNotice('success', `${PROVIDERS[providerKey].label} API key cleared.`);
            } catch (err) {
                showNotice('error', getErrorMessage(err, `Failed to clear ${PROVIDERS[providerKey].label} API key.`));
            } finally {
                setSaving(false);
            }
        };

        const save = async () => {
            setSaving(true);
            try {
                const data = {
                    active_provider: selProv,
                };

                Object.keys(PROVIDERS).forEach(providerKey => {
                    data[`${providerKey}_model`] = providerState[providerKey].model;
                    if (providerState[providerKey].keyInput) {
                        data[`${providerKey}_api_key`] = providerState[providerKey].keyInput;
                    }
                });

                await apiFetch({
                    path: '/block-gen/v1/settings',
                    method: 'POST',
                    data,
                });

                setActiveProvider(selProv);
                setProviderState(current => {
                    const next = { ...current };
                    Object.keys(PROVIDERS).forEach(providerKey => {
                        if (next[providerKey].keyInput) {
                            next[providerKey] = {
                                ...next[providerKey],
                                hasKey: true,
                                maskedKey: next[providerKey].keyInput.substring(0, 7) + '***',
                                keyInput: '',
                            };
                        }
                    });
                    return next;
                });
                showNotice('success', 'Settings saved!');
            } catch (err) {
                showNotice('error', getErrorMessage(err, 'Failed to save settings.'));
            } finally {
                setSaving(false);
            }
        };

        return el('div', { className: 'gaig-settings' },
            el('div', { className: 'gaig-settings__card' },
                el('h3', null, 'Default AI Provider'),
                el('p', { className: 'gaig-settings__info' }, 'Choose which AI powers your block generation. You can also switch per-generation in the Generator tab.'),
                el('div', { className: 'gaig-provider-btns gaig-provider-btns--large gaig-provider-btns--wrap' },
                    ...Object.entries(PROVIDERS).map(([id, p]) =>
                        el('button', {
                            key: id,
                            className: cx('gaig-provider-btn', selProv === id && 'is-active'),
                            style: selProv === id ? { '--prov-color': p.color } : {},
                            onClick: () => setSelProv(id),
                        },
                            el('span', { className: 'gaig-provider-btn__logo' }, p.logo),
                            el('span', null, p.label)
                        )
                    )
                )
            ),
            ...Object.entries(PROVIDERS).map(([providerKey, providerMeta]) =>
                el('div', { key: providerKey, className: 'gaig-settings__card' },
                    el('h3', null, el('span', { className: 'gaig-provider-logo', style: { color: providerMeta.color } }, providerMeta.logo), ` ${providerMeta.label}`),
                    providerState[providerKey].hasKey && el('div', { className: 'gaig-settings__current' },
                        el('span', { className: 'gaig-badge gaig-badge--green' }, 'Configured'),
                        el('code', null, providerState[providerKey].maskedKey)
                    ),
                    el(TextControl, {
                        label: providerState[providerKey].hasKey ? 'Replace Key' : 'API Key',
                        type: 'password',
                        placeholder: providerMeta.keyPlaceholder,
                        value: providerState[providerKey].keyInput,
                        onChange: value => updateProviderState(providerKey, { keyInput: value }),
                    }),
                    el(TextControl, {
                        label: 'Model',
                        value: providerState[providerKey].model,
                        onChange: value => updateProviderState(providerKey, { model: value }),
                        help: `Example: ${providerMeta.modelPlaceholder}`,
                    }),
                    providerState[providerKey].hasKey && el('div', { className: 'gaig-settings__actions' },
                        el(Button, {
                            variant: 'secondary',
                            isDestructive: true,
                            disabled: saving,
                            onClick: () => clearProviderKey(providerKey),
                        }, 'Reset Key')
                    )
                )
            ),
            el('div', { className: 'gaig-settings__footer' },
                el(Button, {
                    variant: 'primary',
                    onClick: save,
                    disabled: saving,
                    isBusy: saving,
                    className: 'gaig-generate-btn',
                    style: { '--prov-color': PROVIDERS[selProv]?.color || '#7fff6e' },
                }, 'Save Settings')
            )
        );
    }

    const root = document.getElementById('gaig-app');
    if (root) {
        if (wp.element.createRoot) {
            wp.element.createRoot(root).render(el(App));
        } else {
            wp.element.render(el(App), root);
        }
    }
})();
