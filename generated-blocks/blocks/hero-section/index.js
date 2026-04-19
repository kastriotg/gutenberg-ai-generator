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
        description: 'A responsive hero section with title, description, buttons, and an image.',
        attributes:  {"tagline":{"type":"string","default":"PREMIUM STRATEGY"},"title":{"type":"string","default":"Elevate Your Vision"},"description":{"type":"string","default":"Redefining spatial aesthetics through structural precision and high-end editorial curation. We transform standard environments into immersive gallery-level experiences."},"button1Text":{"type":"string","default":"Get Started"},"button1Url":{"type":"string","default":"#"},"button2Text":{"type":"string","default":"View Portfolio"},"button2Url":"string","imageUrl":{"type":"string","default":""},"imageAlt":{"type":"string","default":""},"quoteText":{"type":"string","default":"\"Architecture starts when you carefully put two bricks together. There it begins.\""},"quoteIcon":{"type":"string","default":""}},

        edit: function(props) {
            var attributes = props.attributes;
            var setAttributes = props.setAttributes;
var blockProps = useBlockProps();
var onSelectImage = function(media) {
  setAttributes({ imageUrl: media.url, imageAlt: media.alt });
};
var onSelectQuoteIcon = function(media) {
  setAttributes({ quoteIcon: media.url });
};

return el('div', blockProps,
  el(InspectorControls, null,
    el(PanelBody, { title: __('Hero Settings', 'hero-section') },
      el(TextControl, { label: __('Tagline', 'hero-section'), value: attributes.tagline, onChange: function(v){ setAttributes({ tagline: v }); } }),
      el(TextControl, { label: __('Button 1 Text', 'hero-section'), value: attributes.button1Text, onChange: function(v){ setAttributes({ button1Text: v }); } }),
      el(TextControl, { label: __('Button 1 URL', 'hero-section'), value: attributes.button1Url, onChange: function(v){ setAttributes({ button1Url: v }); } }),
      el(TextControl, { label: __('Button 2 Text', 'hero-section'), value: attributes.button2Text, onChange: function(v){ setAttributes({ button2Text: v }); } }),
      el(TextControl, { label: __('Button 2 URL', 'hero-section'), value: attributes.button2Url, onChange: function(v){ setAttributes({ button2Url: v }); } }),
      el('p', null, __('Hero Image', 'hero-section')),
      el(MediaUploadCheck, null,
        el(MediaUpload, {
          onSelect: onSelectImage,
          allowedTypes: ['image'],
          value: attributes.imageUrl,
          render: function(_ref) {
            var open = _ref.open;
            return el(Button, { className: attributes.imageUrl ? 'image-button' : 'button button-large', onClick: open },
              attributes.imageUrl ? el('img', { src: attributes.imageUrl, alt: attributes.imageAlt }) : __('Upload Image', 'hero-section')
            );
          }
        })
      ),
      attributes.imageUrl && el(Button, { onClick: function(){ setAttributes({ imageUrl: '', imageAlt: '' }); }, className: 'button is-small is-destructive' }, __('Remove Image', 'hero-section')),
      el('p', null, __('Quote Icon', 'hero-section')),
      el(MediaUploadCheck, null,
        el(MediaUpload, {
          onSelect: onSelectQuoteIcon,
          allowedTypes: ['image'],
          value: attributes.quoteIcon,
          render: function(_ref2) {
            var open = _ref2.open;
            return el(Button, { className: attributes.quoteIcon ? 'image-button' : 'button button-large', onClick: open },
              attributes.quoteIcon ? el('img', { src: attributes.quoteIcon, alt: 'Quote Icon' }) : __('Upload Icon', 'hero-section')
            );
          }
        })
      ),
      attributes.quoteIcon && el(Button, { onClick: function(){ setAttributes({ quoteIcon: '' }); }, className: 'button is-small is-destructive' }, __('Remove Icon', 'hero-section'))
    )
  ),
  el('div', { className: 'wp-block-generated-hero-section__content' },
    el(RichText, { tagName: 'span', className: 'wp-block-generated-hero-section__tagline', value: attributes.tagline, onChange: function(v){ setAttributes({ tagline: v }); }, placeholder: 'Tagline...' }),
    el(RichText, { tagName: 'h1', className: 'wp-block-generated-hero-section__title', value: attributes.title, onChange: function(v){ setAttributes({ title: v }); }, placeholder: 'Elevate Your Vision' }),
    el(RichText, { tagName: 'p', className: 'wp-block-generated-hero-section__description', value: attributes.description, onChange: function(v){ setAttributes({ description: v }); }, placeholder: 'Redefining spatial aesthetics...' }),
    el('div', { className: 'wp-block-generated-hero-section__buttons' },
      el('a', { href: attributes.button1Url, className: 'wp-block-generated-hero-section__button wp-block-generated-hero-section__button--primary' },
        el(RichText, { tagName: 'span', value: attributes.button1Text, onChange: function(v){ setAttributes({ button1Text: v }); }, placeholder: 'Get Started' }),
        el('span', { className: 'wp-block-generated-hero-section__button-arrow' }, '→')
      ),
      el('a', { href: attributes.button2Url, className: 'wp-block-generated-hero-section__button wp-block-generated-hero-section__button--secondary' },
        el(RichText, { tagName: 'span', value: attributes.button2Text, onChange: function(v){ setAttributes({ button2Text: v }); }, placeholder: 'View Portfolio' })
      )
    )
  ),
  attributes.imageUrl && el('div', { className: 'wp-block-generated-hero-section__image-wrapper' },
    el('img', { src: attributes.imageUrl, alt: attributes.imageAlt, className: 'wp-block-generated-hero-section__image' }),
    el('div', { className: 'wp-block-generated-hero-section__quote-card' },
      attributes.quoteIcon && el('img', { src: attributes.quoteIcon, alt: 'Quote Icon', className: 'wp-block-generated-hero-section__quote-icon' }),
      el(RichText, { tagName: 'p', className: 'wp-block-generated-hero-section__quote-text', value: attributes.quoteText, onChange: function(v){ setAttributes({ quoteText: v }); }, placeholder: '"Architecture starts..."' })
    )
  )
);
        },

        save: function(props) {
            var attributes = props.attributes;
var blockProps = wp.blockEditor.useBlockProps.save();

return el('div', blockProps,
  el('div', { className: 'wp-block-generated-hero-section__content' },
    el(RichText.Content, { tagName: 'span', className: 'wp-block-generated-hero-section__tagline', value: attributes.tagline }),
    el(RichText.Content, { tagName: 'h1', className: 'wp-block-generated-hero-section__title', value: attributes.title }),
    el(RichText.Content, { tagName: 'p', className: 'wp-block-generated-hero-section__description', value: attributes.description }),
    el('div', { className: 'wp-block-generated-hero-section__buttons' },
      el('a', { href: attributes.button1Url, className: 'wp-block-generated-hero-section__button wp-block-generated-hero-section__button--primary' },
        el(RichText.Content, { tagName: 'span', value: attributes.button1Text }),
        el('span', { className: 'wp-block-generated-hero-section__button-arrow' }, '→')
      ),
      el('a', { href: attributes.button2Url, className: 'wp-block-generated-hero-section__button wp-block-generated-hero-section__button--secondary' },
        el(RichText.Content, { tagName: 'span', value: attributes.button2Text })
      )
    )
  ),
  attributes.imageUrl && el('div', { className: 'wp-block-generated-hero-section__image-wrapper' },
    el('img', { src: attributes.imageUrl, alt: attributes.imageAlt, className: 'wp-block-generated-hero-section__image' }),
    el('div', { className: 'wp-block-generated-hero-section__quote-card' },
      attributes.quoteIcon && el('img', { src: attributes.quoteIcon, alt: 'Quote Icon', className: 'wp-block-generated-hero-section__quote-icon' }),
      el(RichText.Content, { tagName: 'p', className: 'wp-block-generated-hero-section__quote-text', value: attributes.quoteText })
    )
  )
);
        }
    });
})();