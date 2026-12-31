import React from "react";
import { useOptions } from "../contexts/OptionsContext";
import CardSearchPage from "../components/cards/CardSearchPage.jsx";
import { JP_COLOR_OPTIONS, JP_SIDE_OPTIONS } from "../components/cards/constants.js";

const CN_CARD_TYPES = ["角色卡", "事件卡", "高潮卡"];

export default function CNCardList() {
	const { cnProductList, cnNeostandardMap, optionsLoading } = useOptions();

	return (
		<CardSearchPage
			titleKey="cnCardList.title"
			subtitleKey="cnCardList.subtitle"
			endpoint="/api/cards/cn"
			optionsSource={cnProductList}
			neostandardMap={cnNeostandardMap}
			optionsLoading={optionsLoading}
			bilingual={false}
			soulParam="soul_min"
			colorOptions={JP_COLOR_OPTIONS}
			sideOptions={JP_SIDE_OPTIONS}
			cardTypes={CN_CARD_TYPES}
			cardTypeLocalePrefix="cnCardList.cardTypes"
			effectLabelKey="enCardList.labelEffect"
			footerNoteKey="cnCardList.attribution"
		/>
	);
}
