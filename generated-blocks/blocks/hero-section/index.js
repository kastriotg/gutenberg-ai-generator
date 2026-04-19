(function() {
    var registerBlockType = wp.blocks.registerBlockType;
    var el                = wp.element.createElement;
    var __                = wp.i18n.__;
    var useBlockProps     = wp.blockEditor.useBlockProps;
    var RichText          = wp.blockEditor.RichText;
    var MediaUpload       = wp.blockEditor.MediaUpload;
    var MediaUploadCheck  = wp.blockEditor.MediaUploadCheck;
    var InspectorControls = wp.blockEditor.InspectorControls;
    var PanelBody         = wp.components.PanelBody;
    var TextControl       = wp.components.TextControl;
    var Button            = wp.components.Button;

    registerBlockType('generated/hero-section', {
        title:       'Hero Section',
        category:    'media',
        description: 'A hero section with a title, description, two buttons, and an optional image with a quote.',
        attributes:  {"tagline":{"type":"string","default":"PREMIUM STRATEGY"},"titlePart1":{"type":"string","default":"Elevate Your"},"titlePart2":{"type":"string","default":"Vision"},"description":{"type":"string","default":"Redefining spatial aesthetics through structural precision and high-end editorial curation. We transform standard environments into immersive gallery-level experiences."},"button1Text":{"type":"string","default":"Get Started"},"button1Link":{"type":"string","default":"#"},"button2Text":{"type":"string","default":"View Portfolio"},"button2Link":{"type":"string","default":"#"},"imageUrl":{"type":"string","default":""},"imageAlt":{"type":"string","default":""},"quoteText":{"type":"string","default":"\"Architecture starts when you carefully put two bricks together. There it begins.\""},"quoteIconUrl":{"type":"string","default":""},"quoteIconAlt":{"type":"string","default":""}},

        edit: function(props) {
            var attributes = props.attributes;
            var setAttributes = props.setAttributes;
var blockProps = useBlockProps({ className: 'wp-block-generated-hero-section' });
var __ = wp.i18n.__;

return el('div', blockProps,
  el(InspectorControls, null,
    el(PanelBody, { title: __('Hero Content', 'generated-hero-section') },
      el(TextControl, { label: __('Tagline', 'generated-hero-section'), value: attributes.tagline, onChange: function(v){ setAttributes({ tagline: v }); } }),
      el(TextControl, { label: __('Title Part 1', 'generated-hero-section'), value: attributes.titlePart1, onChange: function(v){ setAttributes({ titlePart1: v }); } }),
      el(TextControl, { label: __('Title Part 2', 'generated-hero-section'), value: attributes.titlePart2, onChange: function(v){ setAttributes({ titlePart2: v }); } }),
      el(TextControl, { label: __('Description', 'generated-hero-section'), value: attributes.description, onChange: function(v){ setAttributes({ description: v }); } }),
      el(TextControl, { label: __('Button 1 Text', 'generated-hero-section'), value: attributes.button1Text, onChange: function(v){ setAttributes({ button1Text: v }); } }),
      el(TextControl, { label: __('Button 1 Link', 'generated-hero-section'), value: attributes.button1Link, onChange: function(v){ setAttributes({ button1Link: v }); } }),
      el(TextControl, { label: __('Button 2 Text', 'generated-hero-section'), value: attributes.button2Text, onChange: function(v){ setAttributes({ button2Text: v }); } }),
      el(TextControl, { label: __('Button 2 Link', 'generated-hero-section'), value: attributes.button2Link, onChange: function(v){ setAttributes({ button2Link: v }); } })
    ),
    el(PanelBody, { title: __('Hero Image & Quote', 'generated-hero-section') },
      el('p', null, __('Hero Image', 'generated-hero-section')),
      el(MediaUploadCheck, null,
        el(MediaUpload, {
          onSelect: function(media){ setAttributes({ imageUrl: media.url, imageAlt: media.alt }); },
          allowedTypes: ['image'],
          value: attributes.imageUrl,
          render: function(_ref) {
            var open = _ref.open;
            return el(Button, { className: attributes.imageUrl ? 'image-button' : 'button button-large', onClick: open },
              attributes.imageUrl ? el('img', { src: attributes.imageUrl, alt: attributes.imageAlt }) : __('Upload Image', 'generated-hero-section')
            );
          }
        })
      ),
      attributes.imageUrl && el(Button, { onClick: function(){ setAttributes({ imageUrl: '', imageAlt: '' }); }, className: 'button is-small is-destructive' }, __('Remove Image', 'generated-hero-section')),
      el(TextControl, { label: __('Quote Text', 'generated-hero-section'), value: attributes.quoteText, onChange: function(v){ setAttributes({ quoteText: v }); } }),
      el('p', null, __('Quote Icon', 'generated-hero-section')),
      el(MediaUploadCheck, null,
        el(MediaUpload, {
          onSelect: function(media){ setAttributes({ quoteIconUrl: media.url, quoteIconAlt: media.alt }); },
          allowedTypes: ['image'],
          value: attributes.quoteIconUrl,
          render: function(_ref2) {
            var open = _ref2.open;
            return el(Button, { className: attributes.quoteIconUrl ? 'image-button' : 'button button-large', onClick: open },
              attributes.quoteIconUrl ? el('img', { src: attributes.quoteIconUrl, alt: attributes.quoteIconAlt, style: { maxWidth: '48px', height: 'auto' } }) : __('Upload Icon', 'generated-hero-section')
            );
          }
        })
      ),
      attributes.quoteIconUrl && el(Button, { onClick: function(){ setAttributes({ quoteIconUrl: '', quoteIconAlt: '' }); }, className: 'button is-small is-destructive' }, __('Remove Icon', 'generated-hero-section'))
    )
  ),
  el('div', { className: 'wp-block-generated-hero-section__content' },
    el('span', { className: 'wp-block-generated-hero-section__tagline' }, attributes.tagline),
    el('h1', { className: 'wp-block-generated-hero-section__title' },
      el(RichText, { tagName: 'span', value: attributes.titlePart1, onChange: function(v){ setAttributes({ titlePart1: v }); }, placeholder: 'Elevate Your' }),
      el(RichText, { tagName: 'span', className: 'wp-block-generated-hero-section__title-vision', value: attributes.titlePart2, onChange: function(v){ setAttributes({ titlePart2: v }); }, placeholder: 'Vision' })
    ),
    el(RichText, { tagName: 'p', className: 'wp-block-generated-hero-section__description', value: attributes.description, onChange: function(v){ setAttributes({ description: v }); }, placeholder: 'Redefining spatial aesthetics...' }),
    el('div', { className: 'wp-block-generated-hero-section__buttons' },
      el('a', { href: attributes.button1Link, className: 'wp-block-generated-hero-section__button wp-block-generated-hero-section__button--primary' },
        el(RichText, { tagName: 'span', value: attributes.button1Text, onChange: function(v){ setAttributes({ button1Text: v }); }, placeholder: 'Get Started' }),
        el('span', { className: 'wp-block-generated-hero-section__button-arrow' }, '→')
      ),
      el('a', { href: attributes.button2Link, className: 'wp-block-generated-hero-section__button wp-block-generated-hero-section__button--secondary' },
        el(RichText, { tagName: 'span', value: attributes.button2Text, onChange: function(v){ setAttributes({ button2Text: v }); }, placeholder: 'View Portfolio' })
      )
    )
  ),
  attributes.imageUrl && el('div', { className: 'wp-block-generated-hero-section__image-wrapper' },
    el('img', { src: attributes.imageUrl, alt: attributes.imageAlt, className: 'wp-block-generated-hero-section__image' }),
    attributes.quoteText && el('div', { className: 'wp-block-generated-hero-section__quote-card' },
      attributes.quoteIconUrl && el('img', { src: attributes.quoteIconUrl, alt: attributes.quoteIconAlt, className: 'wp-block-generated-hero-section__quote-icon' }),
      el(RichText, { tagName: 'p', value: attributes.quoteText, onChange: function(v){ setAttributes({ quoteText: v }); }, placeholder: '"Architecture starts..."' })
    )
  )
);
        },

        save: function(props) {
            var attributes = props.attributes;
var blockProps = wp.blockEditor.useBlockProps.save({ className: 'wp-block-generated-hero-section' });

return el('div', blockProps,
  el('div', { className: 'wp-block-generated-hero-section__content' },
    el('span', { className: 'wp-block-generated-hero-section__tagline' }, attributes.tagline),
    el('h1', { className: 'wp-block-generated-hero-section__title' },
      el(RichText.Content, { tagName: 'span', value: attributes.titlePart1 }),
      el(RichText.Content, { tagName: 'span', className: 'wp-block-generated-hero-section__title-vision', value: attributes.titlePart2 })
    ),
    el(RichText.Content, { tagName: 'p', className: 'wp-block-generated-hero-section__description', value: attributes.description }),
    el('div', { className: 'wp-block-generated-hero-section__buttons' },
      el('a', { href: attributes.button1Link, className: 'wp-block-generated-hero-section__button wp-block-generated-hero-section__button--primary' },
        el(RichText.Content, { tagName: 'span', value: attributes.button1Text }),
        el('span', { className: 'wp-block-generated-hero-section__button-arrow' }, '→')
      ),
      el('a', { href: attributes.button2Link, className: 'wp-block-generated-hero-section__button wp-block-generated-hero-section__button--secondary' },
        el(RichText.Content, { tagName: 'span', value: attributes.button2Text })
      )
    )
  ),
  attributes.imageUrl && el('div', { className: 'wp-block-generated-hero-section__image-wrapper' },
    el('img', { src: attributes.imageUrl, alt: attributes.imageAlt, className: 'wp-block-generated-hero-section__image' }),
    attributes.quoteText && el('div', { className: 'wp-block-generated-hero-section__quote-card' },
      attributes.quoteIconUrl && el('img', { src: attributes.quoteIconUrl, alt: attributes.quoteIconAlt, className: 'wp-block-generated-hero-section__quote-icon' }),
      el(RichText.Content, { tagName: 'p', value: attributes.quoteText })
    )
  )
);
        }
    });
})();