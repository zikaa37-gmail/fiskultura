import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ArticleAuthor } from '../../features/articles/article.model';
import { UserAvatar } from '../user-avatar/user-avatar';

@Component({
  selector: 'app-author-byline',
  imports: [UserAvatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './author-byline.scss',
  host: { class: 'author-byline', '[class.author-byline-large]': 'large()' },
  template: `
    <app-user-avatar class="author-avatar" [name]="author().name" [photoUrl]="author().photo_url" [size]="large() ? 48 : 36" />
    <span class="author-text">
      <strong>{{ author().name }}</strong>
      @if (author().byline) {
        <span class="small muted">{{ author().byline }}</span>
      }
      @if (date()) {
        <span class="small muted">{{ date() }}</span>
      }
    </span>
  `,
})
export class AuthorByline {
  readonly author = input.required<ArticleAuthor>();
  readonly date = input('');
  readonly large = input(false);

}
