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

    registerBlockType('generated/call-to-action-banner', {
        title:       'Call to Action Banner',
        category:    'media',
        description: 'A banner with a headline, subtext, and a link button.',
        attributes:  {"tagline":{"type":"string","default":"PREMIUM STRATEGY"},"headline":{"type":"string","default":"Elevate Your Vision"},"subtext":{"type":"string","default":"Redefining spatial aesthetics through structural precision and high-end editorial curation. We transform standard environments into immersive gallery-level experiences."},"buttonText":{"type":"string","default":"Get Started"},"buttonLink":{"type":"string","default":"#"},"secondaryButtonText":{"type":"string","default":"View Portfolio"},"secondaryButtonLink":{"type":"string","default":"#"},"imageUrl":{"type":"string","default":""},"imageAlt":{"type":"string","default":""}},

        edit: function(props) {
            var attributes = props.attributes;
            var setAttributes = props.setAttributes;
var blockProps = useBlockProps();
var __ = wp.i18n.__;
var el = wp.element.createElement;
var RichText = wp.blockEditor.RichText;
var InspectorControls = wp.blockEditor.InspectorControls;
var PanelBody = wp.components.PanelBody;
var TextControl = wp.components.TextControl;
var MediaUpload = wp.blockEditor.MediaUpload;
var MediaUploadCheck = wp.blockEditor.MediaUploadCheck;
var Button = wp.components.Button;

return el('div', blockProps,
  el(InspectorControls, null,
    el(PanelBody, { title: __('Banner Settings', 'generated-call-to-action-banner') },
      el(TextControl, { label: __('Primary Button Link', 'generated-call-to-action-banner'), value: attributes.buttonLink, onChange: function(v) { setAttributes({ buttonLink: v }); } }),
      el(TextControl, { label: __('Secondary Button Link', 'generated-call-to-action-banner'), value: attributes.secondaryButtonLink, onChange: function(v) { setAttributes({ secondaryButtonLink: v }); } }),
      el(MediaUploadCheck, null,
        el(MediaUpload, {
          onSelect: function(media) { setAttributes({ imageUrl: media.url, imageAlt: media.alt }); },
          allowedTypes: ['image'],
          value: attributes.imageUrl,
          render: function(_ref) {
            var open = _ref.open;
            return el(Button, { className: attributes.imageUrl ? 'image-button' : 'button button-large', onClick: open },
              attributes.imageUrl ? el('img', { src: attributes.imageUrl, alt: attributes.imageAlt }) : __('Upload Image', 'generated-call-to-action-banner')
            );
          }
        }),
        attributes.imageUrl && el(Button, { onClick: function() { setAttributes({ imageUrl: '', imageAlt: '' }); }, className: 'button is-link is-destructive' }, __('Remove Image', 'generated-call-to-action-banner'))
      )
    )
  ),
  el('div', { className: 'wp-block-generated-call-to-action-banner__content' },
    el(RichText, { tagName: 'p', className: 'wp-block-generated-call-to-action-banner__tagline', value: attributes.tagline, onChange: function(v) { setAttributes({ tagline: v }); }, placeholder: __('Tagline...', 'generated-call-to-action-banner') }),
    el(RichText, { tagName: 'h2', className: 'wp-block-generated-call-to-action-banner__headline', value: attributes.headline, onChange: function(v) { setAttributes({ headline: v }); }, placeholder: __('Headline...', 'generated-call-to-action-banner') }),
    el(RichText, { tagName: 'p', className: 'wp-block-generated-call-to-action-banner__subtext', value: attributes.subtext, onChange: function(v) { setAttributes({ subtext: v }); }, placeholder: __('Subtext...', 'generated-call-to-action-banner') }),
    el('div', { className: 'wp-block-generated-call-to-action-banner__buttons' },
      el(RichText, { tagName: 'a', className: 'wp-block-generated-call-to-action-banner__button wp-block-generated-call-to-action-banner__button--primary', value: attributes.buttonText, onChange: function(v) { setAttributes({ buttonText: v }); }, placeholder: __('Button Text...', 'generated-call-to-action-banner'), href: attributes.buttonLink }),
      el(RichText, { tagName: 'a', className: 'wp-block-generated-call-to-action-banner__button wp-block-generated-call-to-action-banner__button--secondary', value: attributes.secondaryButtonText, onChange: function(v) { setAttributes({ secondaryButtonText: v }); }, placeholder: __('Secondary Button Text...', 'generated-call-to-action-banner'), href: attributes.secondaryButtonLink })
    )
  ),
  attributes.imageUrl && el('div', { className: 'wp-block-generated-call-to-action-banner__image-wrapper' },
    el('img', { src: attributes.imageUrl, alt: attributes.imageAlt, className: 'wp-block-generated-call-to-action-banner__image' })
  )
);
        },

        save: function(props) {
            var attributes = props.attributes;
var blockProps = wp.blockEditor.useBlockProps.save();
var el = wp.element.createElement;
var RichText = wp.blockEditor.RichText;

return el('div', blockProps,
  el('div', { className: 'wp-block-generated-call-to-action-banner__content' },
    el(RichText.Content, { tagName: 'p', className: 'wp-block-generated-call-to-action-banner__tagline', value: attributes.tagline }),
    el(RichText.Content, { tagName: 'h2', className: 'wp-block-generated-call-to-action-banner__headline', value: attributes.headline }),
    el(RichText.Content, { tagName: 'p', className: 'wp-block-generated-call-to-action-banner__subtext', value: attributes.subtext }),
    el('div', { className: 'wp-block-generated-call-to-action-banner__buttons' },
      el(RichText.Content, { tagName: 'a', className: 'wp-block-generated-call-to-action-banner__button wp-block-generated-call-to-action-banner__button--primary', value: attributes.buttonText, href: attributes.buttonLink }),
      el(RichText.Content, { tagName: 'a', className: 'wp-block-generated-call-to-action-banner__button wp-block-generated-call-to-action-banner__button--secondary', value: attributes.secondaryButtonText, href: attributes.secondaryButtonLink })
    )
  ),
  attributes.imageUrl && el('div', { className: 'wp-block-generated-call-to-action-banner__image-wrapper' },
    el('img', { src: attributes.imageUrl, alt: attributes.imageAlt, className: 'wp-block-generated-call-to-action-banner__image' })
  )
);
        }
    });
})();