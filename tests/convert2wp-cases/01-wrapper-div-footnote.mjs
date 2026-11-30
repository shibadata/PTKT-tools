export default async ({ convert, expect, expectKeeps }) => {
    // A wrapper <div> holding a body footnote reference is not the endnote list.
    {
        const r = await convert('blogger', `<div style="text-align: justify;"><h2>Phan mot</h2>
            <p>Van ban<a href="#_ftn1" name="_ftnref1"><sup>[1]</sup></a>.</p>
            <div class="separator" style="clear: both; text-align: center;"><img src="https://blogger.googleusercontent.com/img/b/a/w400-h200/x.jpg" width="400" height="200"></div>
            <ul><li>Muc list</li></ul><p><a href="#_ftnref1" name="_ftn1">[1]</a> Nguon.</p></div>`);
        expectKeeps(r, ['Phan mot', 'x.jpg', 'Muc list', 'Nguon.'], 'div bọc có footnote');
    }
};
