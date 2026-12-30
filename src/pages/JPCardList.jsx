import React from "react";
import { useOptions } from "../contexts/OptionsContext";
import CardSearchPage from "../components/cards/CardSearchPage.jsx";
import { JP_COLOR_OPTIONS, JP_SIDE_OPTIONS } from "../components/cards/constants.js";

const JP_CARD_TYPES = ["キャラ", "イベント", "クライマックス"];

export default function JPCardList() {
	const { productList, jpNeostandardMap, translationMap, optionsLoading } = useOptions();

	return (
		<CardSearchPage
			titleKey="pages.cardList.title"
			subtitleKey="pages.cardList.subtitle"
			endpoint="/api/cards/jp"
			optionsSource={productList}
			neostandardMap={jpNeostandardMap}
			neostandardTranslations={translationMap?.neostandard}
			optionsLoading={optionsLoading}
			bilingual
			soulParam="soul"
			colorOptions={JP_COLOR_OPTIONS}
			sideOptions={JP_SIDE_OPTIONS}
			cardTypes={JP_CARD_TYPES}
			cardTypeLocalePrefix="pages.cardList.cardTypes"
			effectLabelKey="enCardList.labelEffect"
		/>
	);
}
